import type { LayerKind } from '@/lib/types';

/** A layer while editing: server fields + a client-only id and aspect ratio (natural width / height). */
export interface EditorLayer {
  id: string;
  kind: LayerKind;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  aspect: number;
}
