// 大纲树操作工具函数
import { OutlineNode, OutlineDraft, RawOutlineNode } from "./types";

// 生成唯一 ID
const generateId = (): string => {
  return `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// 创建空草稿
export const createEmptyDraft = (productDescription: string): OutlineDraft => {
  return {
    productDescription,
    nodes: [
      {
        id: generateId(),
        title: "问题陈述",
        content: "",
        children: [],
      },
      {
        id: generateId(),
        title: "方案描述",
        content: "",
        children: [],
      },
      {
        id: generateId(),
        title: "技术约束",
        content: "",
        children: [],
      },
      {
        id: generateId(),
        title: "明确不做的事",
        content: "",
        children: [],
      },
      {
        id: generateId(),
        title: "成功标准",
        content: "",
        children: [],
      },
    ],
  };
};

// 标准化 AI 返回的节点树（为每个节点添加 id）
export const normalizeNodeTree = (nodes: RawOutlineNode[]): OutlineNode[] => {
  return nodes.map((node) => ({
    id: generateId(),
    title: node.title,
    content: node.content,
    children: normalizeNodeTree(node.children),
  }));
};

// 标准化单个节点
export const normalizeNode = (node: RawOutlineNode): OutlineNode => {
  return {
    id: generateId(),
    title: node.title,
    content: node.content,
    children: normalizeNodeTree(node.children),
  };
};

// 更新指定节点的字段
export const updateNodeField = (
  nodes: OutlineNode[],
  targetId: string,
  field: "title" | "content",
  value: string
): OutlineNode[] => {
  return nodes.map((node) => {
    if (node.id === targetId) {
      return { ...node, [field]: value };
    }
    if (node.children.length > 0) {
      return {
        ...node,
        children: updateNodeField(node.children, targetId, field, value),
      };
    }
    return node;
  });
};

// 给指定节点追加子节点
export const appendChildNode = (
  nodes: OutlineNode[],
  parentId: string,
  childNode: OutlineNode
): OutlineNode[] => {
  return nodes.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        children: [...node.children, childNode],
      };
    }
    if (node.children.length > 0) {
      return {
        ...node,
        children: appendChildNode(node.children, parentId, childNode),
      };
    }
    return node;
  });
};

// 根据节点 id 替换整棵子树
export const replaceNodeTree = (
  nodes: OutlineNode[],
  targetId: string,
  newNode: OutlineNode
): OutlineNode[] => {
  return nodes.map((node) => {
    if (node.id === targetId) {
      return newNode;
    }
    if (node.children.length > 0) {
      return {
        ...node,
        children: replaceNodeTree(node.children, targetId, newNode),
      };
    }
    return node;
  });
};

// 查找某个节点在树中的路径
export const findNodePath = (
  nodes: OutlineNode[],
  targetId: string,
  path: string[] = []
): string[] | null => {
  for (const node of nodes) {
    const currentPath = [...path, node.title];
    if (node.id === targetId) {
      return currentPath;
    }
    if (node.children.length > 0) {
      const result = findNodePath(node.children, targetId, currentPath);
      if (result) {
        return result;
      }
    }
  }
  return null;
};

// 查找节点
export const findNode = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode | null => {
  for (const node of nodes) {
    if (node.id === targetId) {
      return node;
    }
    if (node.children.length > 0) {
      const result = findNode(node.children, targetId);
      if (result) {
        return result;
      }
    }
  }
  return null;
};

// 删除节点（递归删除所有子节点）
export const deleteNode = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode[] => {
  return nodes
    .filter((node) => node.id !== targetId)
    .map((node) => {
      if (node.children.length > 0) {
        return {
          ...node,
          children: deleteNode(node.children, targetId),
        };
      }
      return node;
    });
};

// 在指定节点后面添加同辈节点
export const addSiblingNode = (
  nodes: OutlineNode[],
  targetId: string,
  newNode: OutlineNode
): OutlineNode[] => {
  // 查找目标节点的位置
  const insertAfterTarget = (currentNodes: OutlineNode[]): OutlineNode[] => {
    for (let i = 0; i < currentNodes.length; i++) {
      if (currentNodes[i].id === targetId) {
        // 在当前位置后面插入新节点
        return [
          ...currentNodes.slice(0, i + 1),
          newNode,
          ...currentNodes.slice(i + 1),
        ];
      }
      if (currentNodes[i].children.length > 0) {
        const newChildren = insertAfterTarget(currentNodes[i].children);
        if (newChildren !== currentNodes[i].children) {
          return currentNodes.map((n, idx) =>
            idx === i ? { ...n, children: newChildren } : n
          );
        }
      }
    }
    return currentNodes;
  };
  
  return insertAfterTarget(nodes);
};

// Mock 数据：用于测试大纲编辑功能
export const createMockDraft = (): OutlineDraft => {
  return {
    productDescription: "一个帮助用户管理周周期任务的移动应用，支持自定义周期设置和智能提醒。",
    nodes: [
      {
        id: generateId(),
        title: "问题陈述",
        content: "现有任务管理应用大多只支持每日或固定周期提醒，无法满足用户灵活的周周期任务需求。\n\n例如：\n1. 每周一、三、五健身\n2. 每两周一次的团队会议\n3. 每月第一周的周一提交报告",
        children: [
          {
            id: generateId(),
            title: "目标用户",
            content: "1. 上班族：需要管理规律性的工作任务\n2. 健身爱好者：需要安排周期性的锻炼计划\n3. 学生：需要管理周期性的学习任务",
            children: [],
          },
          {
            id: generateId(),
            title: "核心痛点",
            content: "1. 无法设置灵活的周周期\n2. 提醒不够精准\n3. 多设备同步困难",
            children: [],
          },
        ],
      },
      {
        id: generateId(),
        title: "方案描述",
        content: "开发一款支持周周期任务管理的移动应用，核心功能包括：",
        children: [
          {
            id: generateId(),
            title: "任务创建",
            content: "1. 支持创建一次性任务和周期任务\n2. 周期任务可自定义周日期选择\n3. 支持设置任务优先级和标签",
            children: [],
          },
          {
            id: generateId(),
            title: "智能提醒",
            content: "1. 按照用户配置的周日期精准触发提醒\n2. 支持多种提醒方式（通知、震动、声音）\n3. 可设置提前提醒时间",
            children: [],
          },
          {
            id: generateId(),
            title: "数据同步",
            content: "1. 支持跨端数据同步（iOS、Android、Web）\n2. 实时同步，确保数据一致性\n3. 支持离线模式，联网后自动同步",
            children: [],
          },
        ],
      },
      {
        id: generateId(),
        title: "技术约束",
        content: "1. 需支持跨端数据同步，如移动端、Web端，确保用户在不同设备上的自定义周周期任务数据一致\n2. 周周期任务的提醒逻辑需精准，按照用户配置的周日期触发提醒\n3. 数据存储需保证用户任务信息的安全性和隐私性",
        children: [],
      },
      {
        id: generateId(),
        title: "明确不做的事",
        content: "1. 本版本不支持任务的协作和共享功能\n2. 不支持任务的附件上传\n3. 不支持语音创建任务",
        children: [],
      },
      {
        id: generateId(),
        title: "成功标准",
        content: "1. 用户能够在 30 秒内完成一个周周期任务的创建\n2. 提醒准确率达到 99.9%\n3. 数据同步延迟控制在 3 秒以内\n4. 首月用户留存率达到 40%",
        children: [],
      },
    ],
  };
};

// 将树转换为无 id 的 JSON（用于发送给 AI）
export const stripNodeIds = (nodes: OutlineNode[]): RawOutlineNode[] => {
  return nodes.map((node) => ({
    title: node.title,
    content: node.content,
    children: stripNodeIds(node.children),
  }));
};

// 查找节点的父节点和索引
export const findParentAndIndex = (
  nodes: OutlineNode[],
  targetId: string,
  parentNodes: OutlineNode[] | null = null
): { parentNodes: OutlineNode[] | null; index: number; node: OutlineNode | null } => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === targetId) {
      return { parentNodes: parentNodes || nodes, index: i, node: nodes[i] };
    }
    if (nodes[i].children.length > 0) {
      const result = findParentAndIndex(nodes[i].children, targetId, nodes[i].children);
      if (result.node) {
        return result;
      }
    }
  }
  return { parentNodes: null, index: -1, node: null };
};

// 增加缩进：将节点移动到上一个兄弟节点的最后一个子节点
export const increaseIndent = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode[] => {
  const { parentNodes, index, node } = findParentAndIndex(nodes, targetId);
  
  // 如果是根节点或第一个节点，无法增加缩进
  if (!parentNodes || index <= 0 || !node) {
    return nodes;
  }
  
  // 获取上一个兄弟节点
  const prevSibling = parentNodes[index - 1];
  
  // 深拷贝节点树
  const newNodes = JSON.parse(JSON.stringify(nodes)) as OutlineNode[];
  
  // 从原位置移除目标节点
  const removeNode = (currentNodes: OutlineNode[]): OutlineNode[] => {
    return currentNodes
      .filter((n) => n.id !== targetId)
      .map((n) => ({
        ...n,
        children: n.children.length > 0 ? removeNode(n.children) : n.children,
      }));
  };
  
  // 将目标节点添加到上一个兄弟节点的子节点末尾
  const addToPrevSibling = (currentNodes: OutlineNode[]): OutlineNode[] => {
    return currentNodes.map((n) => {
      if (n.id === prevSibling.id) {
        return {
          ...n,
          children: [...n.children, JSON.parse(JSON.stringify(node))],
        };
      }
      return {
        ...n,
        children: n.children.length > 0 ? addToPrevSibling(n.children) : n.children,
      };
    });
  };
  
  const removedNodes = removeNode(newNodes);
  return addToPrevSibling(removedNodes);
};

// 减少缩进：将节点移动到父节点的下一个兄弟位置
export const decreaseIndent = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode[] => {
  const { parentNodes, index, node } = findParentAndIndex(nodes, targetId);
  
  // 如果是根节点（parentNodes 就是 nodes 本身），无法减少缩进
  if (!parentNodes || !node || parentNodes === nodes) {
    return nodes;
  }
  
  // 找到包含 parentNodes 的父节点
  const findContainingParent = (
    currentNodes: OutlineNode[],
    targetParentNodes: OutlineNode[]
  ): OutlineNode | null => {
    for (const n of currentNodes) {
      if (n.children === targetParentNodes || n.children.some(c => parentNodes.includes(c))) {
        return n;
      }
      if (n.children.length > 0) {
        const result = findContainingParent(n.children, targetParentNodes);
        if (result) return result;
      }
    }
    return null;
  };
  
  // 找到父节点
  const findParent = (
    currentNodes: OutlineNode[],
    targetId: string
  ): { parent: OutlineNode | null; grandparentNodes: OutlineNode[] | null; parentIndex: number } => {
    for (let i = 0; i < currentNodes.length; i++) {
      if (currentNodes[i].children.some(c => c.id === targetId)) {
        return { parent: currentNodes[i], grandparentNodes: currentNodes, parentIndex: i };
      }
      if (currentNodes[i].children.length > 0) {
        const result = findParent(currentNodes[i].children, targetId);
        if (result.parent) return result;
      }
    }
    return { parent: null, grandparentNodes: null, parentIndex: -1 };
  };
  
  const { parent, grandparentNodes, parentIndex } = findParent(nodes, targetId);
  
  // 如果父节点是根节点，无法减少缩进
  if (!parent || !grandparentNodes) {
    return nodes;
  }
  
  // 深拷贝节点树
  const newNodes = JSON.parse(JSON.stringify(nodes)) as OutlineNode[];
  
  // 从父节点中移除目标节点
  const removeFromParent = (currentNodes: OutlineNode[]): OutlineNode[] => {
    return currentNodes.map((n) => {
      if (n.id === parent.id) {
        return {
          ...n,
          children: n.children.filter(c => c.id !== targetId),
        };
      }
      return {
        ...n,
        children: n.children.length > 0 ? removeFromParent(n.children) : n.children,
      };
    });
  };
  
  // 将目标节点插入到父节点之后
  const insertAfterParent = (currentNodes: OutlineNode[]): OutlineNode[] => {
    const result: OutlineNode[] = [];
    for (const n of currentNodes) {
      result.push(n);
      if (n.id === parent.id) {
        result.push(JSON.parse(JSON.stringify(node)));
      }
    }
    return result;
  };
  
  const removedNodes = removeFromParent(newNodes);
  
  // 递归应用插入
  const applyInsert = (currentNodes: OutlineNode[]): OutlineNode[] => {
    for (let i = 0; i < currentNodes.length; i++) {
      if (currentNodes[i].id === parent.id) {
        return [
          ...currentNodes.slice(0, i + 1),
          JSON.parse(JSON.stringify(node)),
          ...currentNodes.slice(i + 1),
        ];
      }
      if (currentNodes[i].children.length > 0) {
        const newChildren = applyInsert(currentNodes[i].children);
        if (newChildren !== currentNodes[i].children) {
          return currentNodes.map((n, idx) =>
            idx === i ? { ...n, children: newChildren } : n
          );
        }
      }
    }
    return currentNodes;
  };
  
  return applyInsert(removedNodes);
};

// 节点上升：在同级节点中向上移动
export const moveNodeUp = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode[] => {
  const { parentNodes, index, node } = findParentAndIndex(nodes, targetId);
  
  // 如果是第一个节点，无法上升
  if (!parentNodes || index <= 0 || !node) {
    return nodes;
  }
  
  // 深拷贝节点树
  const newNodes = JSON.parse(JSON.stringify(nodes)) as OutlineNode[];
  
  // 找到并交换位置
  const swapNodes = (currentNodes: OutlineNode[]): OutlineNode[] => {
    for (let i = 0; i < currentNodes.length; i++) {
      // 检查是否在当前层级
      if (currentNodes[i].id === targetId && i > 0) {
        // 交换当前位置和前一个位置
        const result = [...currentNodes];
        [result[i - 1], result[i]] = [result[i], result[i - 1]];
        return result;
      }
      if (currentNodes[i].children.length > 0) {
        const newChildren = swapNodes(currentNodes[i].children);
        if (newChildren !== currentNodes[i].children) {
          return currentNodes.map((n, idx) =>
            idx === i ? { ...n, children: newChildren } : n
          );
        }
      }
    }
    return currentNodes;
  };
  
  return swapNodes(newNodes);
};

// 节点下降：在同级节点中向下移动
export const moveNodeDown = (
  nodes: OutlineNode[],
  targetId: string
): OutlineNode[] => {
  const { parentNodes, index, node } = findParentAndIndex(nodes, targetId);
  
  // 如果是最后一个节点，无法下降
  if (!parentNodes || index < 0 || index >= parentNodes.length - 1 || !node) {
    return nodes;
  }
  
  // 深拷贝节点树
  const newNodes = JSON.parse(JSON.stringify(nodes)) as OutlineNode[];
  
  // 找到并交换位置
  const swapNodes = (currentNodes: OutlineNode[]): OutlineNode[] => {
    for (let i = 0; i < currentNodes.length; i++) {
      // 检查是否在当前层级
      if (currentNodes[i].id === targetId && i < currentNodes.length - 1) {
        // 交换当前位置和后一个位置
        const result = [...currentNodes];
        [result[i], result[i + 1]] = [result[i + 1], result[i]];
        return result;
      }
      if (currentNodes[i].children.length > 0) {
        const newChildren = swapNodes(currentNodes[i].children);
        if (newChildren !== currentNodes[i].children) {
          return currentNodes.map((n, idx) =>
            idx === i ? { ...n, children: newChildren } : n
          );
        }
      }
    }
    return currentNodes;
  };
  
  return swapNodes(newNodes);
};
