/** Where each seat and the centre slot are on screen, so cards can travel between them. */
const anchors = new Map<string, HTMLElement>();

export const anchor = (id: string) => (element: HTMLElement | null) => {
  if (!element) return;
  anchors.set(id, element);
  return () => { if (anchors.get(id) === element) anchors.delete(id); };
};

export function anchorPoint(id: string): { x: number; y: number } | null {
  const box = anchors.get(id)?.getBoundingClientRect();
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null;
}
