"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  OnnxNetwork,
  OnnxNetworkTree as OnnxNetworkTreeData,
  OnnxWeightMeta,
} from "@/api/api";
import { isWeightModuleName, isWeightOp } from "@/lib/weight-ops";

type Props = {
  data: OnnxNetwork;
  onSelectionChange?: (selection: {
    paths: string[];
    weightNames: string[];
  }) => void;
};

type SelectionState = "none" | "partial" | "all";

function filterSelectableWeights(
  weights: Record<string, OnnxWeightMeta[]>,
): Record<string, OnnxWeightMeta[]> {
  const out: Record<string, OnnxWeightMeta[]> = {};
  for (const [path, list] of Object.entries(weights)) {
    const kept = list.filter((w) => isWeightOp(w.op_type));
    if (kept.length > 0) out[path] = kept;
  }
  return out;
}

function countNodes(tree: OnnxNetworkTreeData): number {
  return Object.keys(tree).reduce(
    (acc, key) => acc + 1 + countNodes(tree[key]),
    0,
  );
}

/**
 * 선택 가능한 path 들을 path 기준으로 모은다.
 * - weights 맵이 있으면: op_type 필터 통과한 weight path
 * - tree 만 있으면: leaf 이면서 weight 모듈 이름에 해당하는 path
 */
function buildSelectablePathsByPath(
  tree: OnnxNetworkTreeData,
  weights: Record<string, OnnxWeightMeta[]>,
): Map<string, string[]> {
  const hasBackendWeights = Object.keys(weights).length > 0;
  const cache = new Map<string, string[]>();

  function selectableAt(path: string): boolean {
    if (hasBackendWeights) {
      return (weights[path] ?? []).some((w) => isWeightOp(w.op_type));
    }
    const segment = path.split("/").pop() ?? "";
    return isWeightModuleName(segment);
  }

  function walk(subtree: OnnxNetworkTreeData, path: string): string[] {
    const cached = cache.get(path);
    if (cached) return cached;

    const result: string[] = [];
    if (selectableAt(path)) {
      result.push(path);
    }
    for (const key of Object.keys(subtree)) {
      const childPath = path ? `${path}/${key}` : key;
      const childKeys = Object.keys(subtree[key]);
      if (childKeys.length === 0) {
        if (selectableAt(childPath)) result.push(childPath);
      } else {
        result.push(...walk(subtree[key], childPath));
      }
    }
    cache.set(path, result);
    return result;
  }

  for (const key of Object.keys(tree)) {
    walk(tree[key], key);
  }
  return cache;
}

export function OnnxNetworkTree({ data, onSelectionChange }: Props) {
  const tree = data.tree;
  const weights = data.weights;
  const hasBackendWeights = Object.keys(weights).length > 0;

  const filteredWeights = useMemo(
    () => (hasBackendWeights ? filterSelectableWeights(weights) : weights),
    [weights, hasBackendWeights],
  );

  const roots = useMemo(() => Object.keys(tree), [tree]);
  const totalNodes = useMemo(() => countNodes(tree), [tree]);

  const selectablePathsByPath = useMemo(
    () => buildSelectablePathsByPath(tree, filteredWeights),
    [tree, filteredWeights],
  );

  const totalSelectable = useMemo(() => {
    const seen = new Set<string>();
    for (const paths of selectablePathsByPath.values()) {
      for (const p of paths) seen.add(p);
    }
    return seen.size;
  }, [selectablePathsByPath]);

  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    setSelectedPaths(new Set());
  }, [data]);

  useEffect(() => {
    const paths = Array.from(selectedPaths);
    const weightNames: string[] = [];
    for (const p of paths) {
      const list = filteredWeights[p];
      if (list && list.length > 0) {
        for (const w of list) weightNames.push(w.name);
      } else {
        weightNames.push(p);
      }
    }
    onSelectionChange?.({ paths, weightNames });
  }, [selectedPaths, filteredWeights, onSelectionChange]);

  const getState = useCallback(
    (path: string): SelectionState => {
      const spaths = selectablePathsByPath.get(path);
      if (!spaths || spaths.length === 0) return "none";
      let count = 0;
      for (const p of spaths) if (selectedPaths.has(p)) count++;
      if (count === 0) return "none";
      if (count === spaths.length) return "all";
      return "partial";
    },
    [selectablePathsByPath, selectedPaths],
  );

  const togglePath = useCallback(
    (path: string) => {
      const spaths = selectablePathsByPath.get(path);
      if (!spaths || spaths.length === 0) return;
      setSelectedPaths((prev) => {
        const allSelected = spaths.every((p) => prev.has(p));
        const next = new Set(prev);
        if (allSelected) {
          for (const p of spaths) next.delete(p);
        } else {
          for (const p of spaths) next.add(p);
        }
        return next;
      });
    },
    [selectablePathsByPath],
  );

  const clearSelection = useCallback(() => {
    setSelectedPaths(new Set());
  }, []);

  const selectAll = useCallback(() => {
    const next = new Set<string>();
    for (const root of roots) {
      const spaths = selectablePathsByPath.get(root) ?? [];
      for (const p of spaths) next.add(p);
    }
    setSelectedPaths(next);
  }, [roots, selectablePathsByPath]);

  if (roots.length === 0) {
    return (
      <div className="network-tree-wrap">
        <p className="network-tree-meta">탐색할 모듈이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="network-tree-wrap">
      <div className="network-tree-meta">
        <span>
          루트 {roots.length} · 노드 {totalNodes} · 선택 가능 {totalSelectable}
        </span>
        <span className="network-tree-meta-spacer" />
        <span className="network-tree-selected">선택 {selectedPaths.size}</span>
        <button
          type="button"
          className="network-tree-action"
          onClick={selectAll}
          disabled={totalSelectable === 0 || getState(roots[0]) === "all"}
        >
          전체 선택
        </button>
        <button
          type="button"
          className="network-tree-action"
          onClick={clearSelection}
          disabled={selectedPaths.size === 0}
        >
          해제
        </button>
      </div>
      <ul className="network-tree-root">
        {roots.map((name) => (
          <TreeNode
            key={name}
            name={name}
            path={name}
            subtree={tree[name]}
            weights={filteredWeights}
            selectablePathsByPath={selectablePathsByPath}
            hasBackendWeights={hasBackendWeights}
            getState={getState}
            onToggle={togglePath}
          />
        ))}
      </ul>
    </div>
  );
}

type TreeNodeProps = {
  name: string;
  path: string;
  subtree: OnnxNetworkTreeData;
  weights: Record<string, OnnxWeightMeta[]>;
  selectablePathsByPath: Map<string, string[]>;
  hasBackendWeights: boolean;
  getState: (path: string) => SelectionState;
  onToggle: (path: string) => void;
};

function TreeNode({
  name,
  path,
  subtree,
  weights,
  selectablePathsByPath,
  hasBackendWeights,
  getState,
  onToggle,
}: TreeNodeProps) {
  const [open, setOpen] = useState(false);
  const children = Object.keys(subtree);
  const hasChildren = children.length > 0;

  const ownWeights = weights[path] ?? [];
  const selectableCount = selectablePathsByPath.get(path)?.length ?? 0;
  const checkable = selectableCount > 0;
  const isLeaf = !hasChildren;
  const showWeightBadge =
    hasBackendWeights && ownWeights.length > 0
      ? ownWeights[0].op_type
      : isLeaf && checkable
        ? "weight"
        : null;

  const state = getState(path);
  const checkRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (checkRef.current) {
      checkRef.current.indeterminate = state === "partial";
    }
  }, [state]);

  return (
    <li className="network-tree-item">
      <div
        className={`network-tree-row${hasChildren ? "" : " is-leaf"}${
          state === "all" ? " is-checked" : ""
        }${state === "partial" ? " is-partial" : ""}${
          checkable ? "" : " is-disabled"
        }`}
      >
        <input
          ref={checkRef}
          type="checkbox"
          className="network-tree-check"
          checked={state === "all"}
          disabled={!checkable}
          onChange={() => onToggle(path)}
          aria-label={`${name} 선택`}
          title={
            checkable
              ? `선택 가능 ${selectableCount}개`
              : "선택할 수 없는 모듈"
          }
        />
        <button
          type="button"
          className="network-tree-toggle"
          onClick={() => hasChildren && setOpen((v) => !v)}
          disabled={!hasChildren}
          aria-expanded={hasChildren ? open : undefined}
          title={path}
        >
          <span className="network-tree-caret" aria-hidden>
            {hasChildren ? (open ? "▾" : "▸") : "·"}
          </span>
          <span className="network-tree-name">{name}</span>
          {showWeightBadge && (
            <span className="network-tree-badge">
              {showWeightBadge}
              {ownWeights.length > 1 ? ` ×${ownWeights.length}` : ""}
            </span>
          )}
          {hasChildren && (
            <span className="network-tree-count">{children.length}</span>
          )}
        </button>
      </div>
      {hasChildren && open && (
        <ul className="network-tree-children">
          {children.map((child) => (
            <TreeNode
              key={`${path}/${child}`}
              name={child}
              path={`${path}/${child}`}
              subtree={subtree[child]}
              weights={weights}
              selectablePathsByPath={selectablePathsByPath}
              hasBackendWeights={hasBackendWeights}
              getState={getState}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
