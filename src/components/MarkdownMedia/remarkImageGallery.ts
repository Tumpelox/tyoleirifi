interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, string>;
  };
}

function isWhitespaceText(node: MdastNode): boolean {
  return node.type === "text" && (!node.value || node.value.trim() === "");
}

function extractOnlyImages(node: MdastNode): MdastNode[] | null {
  if (node.type !== "paragraph" || !node.children || node.children.length === 0) {
    return null;
  }

  const images: MdastNode[] = [];
  for (const child of node.children) {
    if (child.type === "image") {
      images.push(child);
    } else if (!isWhitespaceText(child) && child.type !== "break") {
      return null;
    }
  }

  return images.length > 0 ? images : null;
}

/**
 * Remark plugin that unwraps standalone image paragraphs and merges
 * consecutive image-only paragraphs into a single media group container.
 * This prevents `<figure>` inside `<p>` hydration errors and enables
 * automatic responsive galleries when multiple images are placed together.
 */
export default function remarkImageGallery() {
  return (tree: MdastNode) => {
    if (!tree.children) return;

    const nextChildren: MdastNode[] = [];
    let pendingImages: MdastNode[] = [];

    const flushPending = () => {
      if (pendingImages.length === 0) return;

      nextChildren.push({
        type: "paragraph",
        children: pendingImages,
        data: {
          hName: "div",
          hProperties: {
            "data-markdown-media": "group",
            "data-media-count": String(pendingImages.length),
          },
        },
      });
      pendingImages = [];
    };

    for (const child of tree.children) {
      const images = extractOnlyImages(child);
      if (images) {
        pendingImages.push(...images);
      } else {
        flushPending();
        nextChildren.push(child);
      }
    }

    flushPending();
    tree.children = nextChildren;
  };
}
