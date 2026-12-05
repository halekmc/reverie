import { forwardRef, memo, useMemo, useSyncExternalStore } from 'react'
import { Group, Image as KImage, Layer, Rect, Shape, Stage, Text } from 'react-konva'
import type Konva from 'konva'
import type { Background, Board, BoardElement, ImageElement, Shadow, StickerElement, TextElement } from '../lib/types'
import { useImage } from '../lib/assets'
import { processImage } from '../lib/filters'
import { patternTile, textureTile } from '../lib/textures'
import { STICKER_MAP, stickerUrl } from '../lib/stickers'
import { coverCrop, displayText, maskPath, photoBox, ransomLayout, textHeight } from './geometry'
import { fontsVersion, onFontsLoaded } from '../lib/fonts'

export const useFontsVersion = () => useSyncExternalStore(onFontsLoaded as (cb: () => void) => () => void, fontsVersion)

const shadowProps = (s?: Shadow) =>
  s?.enabled
    ? { shadowColor: s.color, shadowBlur: s.blur, shadowOffsetX: s.offsetX, shadowOffsetY: s.offsetY, shadowOpacity: s.opacity, shadowForStrokeEnabled: false }
    : { shadowEnabled: false }

export function BackgroundNodes({ bg, width, height }: { bg: Background; width: number; height: number }) {
  const tex = textureTile(bg.texture)
  const pat = patternTile(bg.pattern, bg.patternColor, bg.patternScale)
  const grad = bg.gradient
  const gradProps = useMemo(() => {
    if (!grad) return {}
    const a = (grad.angle * Math.PI) / 180
    const cx = width / 2, cy = height / 2
    const len = (Math.abs(Math.cos(a)) * width + Math.abs(Math.sin(a)) * height) / 2
    return {
      fillLinearGradientStartPoint: { x: cx - Math.cos(a) * len, y: cy - Math.sin(a) * len },
      fillLinearGradientEndPoint: { x: cx + Math.cos(a) * len, y: cy + Math.sin(a) * len },
      fillLinearGradientColorStops: [0, grad.from, 1, grad.to],
    }
  }, [grad, width, height])
  return (
    <Group listening={false} name="background">
      <Rect width={width} height={height} fill={grad ? undefined : bg.color} {...gradProps} />
      {pat && <Rect width={width} height={height} fillPatternImage={pat as unknown as HTMLImageElement} fillPatternRepeat="repeat" opacity={0.9} />}
      {tex && (
        <Rect width={width} height={height} fillPatternImage={tex as unknown as HTMLImageElement} fillPatternRepeat="repeat" opacity={bg.textureOpacity} globalCompositeOperation="soft-light" />
      )}
    </Group>
  )
}

export interface NodeBindings {
  draggable: boolean
  onDragStart?: (e: Konva.KonvaEventObject<DragEvent>) => void
  onDragMove?: (e: Konva.KonvaEventObject<DragEvent>) => void
  onDragEnd?: (e: Konva.KonvaEventObject<DragEvent>) => void
  onTransformEnd?: (e: Konva.KonvaEventObject<Event>) => void
  onPointerDown?: (e: Konva.KonvaEventObject<PointerEvent>) => void
  onDblClick?: (e: Konva.KonvaEventObject<MouseEvent>) => void
  onDblTap?: (e: Konva.KonvaEventObject<Event>) => void
}

const ImageNode = memo(function ImageNode({ el, b }: { el: ImageElement; b?: NodeBindings }) {
  const { img, failed } = useImage(el.src)
  const fkey = JSON.stringify(el.filter)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const source = useMemo(() => (img ? processImage(img, el.src, el.filter) : undefined), [img, el.src, fkey])
  const box = photoBox(el)
  const { width: w, height: h } = el
  const nw = source ? (source as HTMLImageElement).naturalWidth || (source as HTMLCanvasElement).width : 1
  const nh = source ? (source as HTMLImageElement).naturalHeight || (source as HTMLCanvasElement).height : 1
  const crop = source ? coverCrop(nw, nh, box.w, box.h, el.cropZoom, el.focusX, el.focusY) : undefined
  const mask = el.frame === 'polaroid' || el.frame === 'border' ? 'rect' : el.mask
  const outerMask = el.frame === 'sticker' ? el.mask : 'rect'
  return (
    <Group id={el.id} name="element" x={el.x} y={el.y} offsetX={w / 2} offsetY={h / 2} width={w} height={h} rotation={el.rotation} opacity={el.opacity} {...b}>
      {el.frame === 'none' ? (
        <Shape
          sceneFunc={(ctx, shape) => {
            maskPath(ctx, 0, 0, w, h, el.mask, el.radius)
            ctx.fillStrokeShape(shape)
          }}
          fill={source ? '#00000001' : failed ? '#d9cbb8' : '#e8dfd1'}
          {...shadowProps(el.shadow)}
        />
      ) : (
        <Shape
          sceneFunc={(ctx, shape) => {
            maskPath(ctx, 0, 0, w, h, outerMask, el.frame === 'sticker' ? el.radius + el.borderWidth : 0)
            ctx.fillStrokeShape(shape)
          }}
          fill={el.frameColor}
          {...shadowProps(el.shadow)}
        />
      )}
      <Group clipFunc={(ctx) => maskPath(ctx as unknown as CanvasRenderingContext2D, box.x, box.y, box.w, box.h, mask, el.radius)}>
        {source && crop ? (
          <KImage
            image={source as HTMLImageElement}
            x={el.flipX ? box.x + box.w : box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            scaleX={el.flipX ? -1 : 1}
            crop={crop}
          />
        ) : (
          <Rect x={box.x} y={box.y} width={box.w} height={box.h} fill={failed ? '#d9cbb8' : '#e8dfd1'} />
        )}
      </Group>
      {el.frame === 'polaroid' && el.caption ? (
        <Text
          x={box.x}
          y={box.y + box.h}
          width={box.w}
          height={box.bottom + (h - box.y - box.h - box.bottom)}
          text={el.caption}
          fontFamily={el.captionFont ?? 'Caveat'}
          fontSize={Math.max(10, box.bottom * 0.36)}
          fill={el.captionColor ?? '#3a332d'}
          align="center"
          verticalAlign="middle"
          wrap="none"
          ellipsis
        />
      ) : null}
      {failed && <Text x={0} y={h / 2 - 10} width={w} align="center" text="Image unavailable" fontSize={Math.max(10, w / 18)} fill="#8a7a68" fontFamily="Instrument Sans" />}
    </Group>
  )
})

const TextNode = memo(function TextNode({ el, b }: { el: TextElement; b?: NodeBindings; v?: number }) {
  const h = textHeight(el)
  const common = { fontFamily: el.fontFamily, fontSize: el.fontSize, fontStyle: el.fontStyle, letterSpacing: el.letterSpacing, lineHeight: el.lineHeight, width: el.width, align: el.align, wrap: 'word' as const }
  if (el.effect === 'ransom') {
    const { tiles } = ransomLayout(el)
    return (
      <Group id={el.id} name="element" x={el.x} y={el.y} offsetX={el.width / 2} offsetY={h / 2} width={el.width} height={h} rotation={el.rotation} opacity={el.opacity} {...b}>
        <Rect width={el.width} height={h} fill="#00000001" />
        {tiles.map((t, i) => (
          <Group key={i} x={t.x + t.w / 2} y={t.y + t.h / 2} rotation={t.rot} offsetX={t.w / 2} offsetY={t.h / 2}>
            <Rect width={t.w} height={t.h} fill={t.bg} shadowColor="#000" shadowOpacity={0.15} shadowBlur={4} shadowOffsetY={2} />
            <Text width={t.w} height={t.h} text={t.ch} fontFamily={t.font} fontStyle={t.italic ? 'italic' : 'normal'} fontSize={el.fontSize} fill={t.fg} align="center" verticalAlign="middle" />
          </Group>
        ))}
      </Group>
    )
  }
  const padX = el.fontSize * 0.28
  const padY = el.fontSize * 0.12
  return (
    <Group id={el.id} name="element" x={el.x} y={el.y} offsetX={el.width / 2} offsetY={h / 2} width={el.width} height={h} rotation={el.rotation} opacity={el.opacity} {...b}>
      {el.effect === 'highlight' ? (
        <Rect x={-padX} y={-padY} width={el.width + padX * 2} height={h + padY * 2} fill={el.effectColor} />
      ) : (
        <Rect width={el.width} height={h} fill="#00000001" />
      )}
      <Text
        text={displayText(el)}
        {...common}
        fill={el.effect === 'outline' ? 'transparent' : el.fill}
        stroke={el.effect === 'outline' ? el.fill : undefined}
        strokeWidth={el.effect === 'outline' ? Math.max(1, el.fontSize / 40) : 0}
        {...shadowProps(el.shadow)}
      />
    </Group>
  )
})

const StickerNode = memo(function StickerNode({ el, b }: { el: StickerElement; b?: NodeBindings }) {
  const url = stickerUrl(el.kind, el.color, el.color2)
  const { img } = useImage(url)
  const def = STICKER_MAP[el.kind]
  const lb = def?.labelBox
  const { width: w, height: h } = el
  return (
    <Group id={el.id} name="element" x={el.x} y={el.y} offsetX={w / 2} offsetY={h / 2} width={w} height={h} rotation={el.rotation} opacity={el.opacity} {...b}>
      <Rect width={w} height={h} fill="#00000001" />
      {img && <KImage image={img} width={w} height={h} x={el.flipX ? w : 0} scaleX={el.flipX ? -1 : 1} {...shadowProps(el.shadow)} />}
      {lb && el.label ? (
        <Text
          x={lb.x * w}
          y={lb.y * h}
          width={lb.w * w}
          height={lb.h * h}
          text={lb.upper ? el.label.toUpperCase() : el.label}
          fontFamily={lb.font}
          fontStyle={lb.style ?? 'normal'}
          fontSize={lb.size * h}
          letterSpacing={(lb.spacing ?? 0) * (h / def.h)}
          fill={lb.color === 'c1' ? el.color : lb.color === 'c2' ? el.color2 : lb.color}
          align={lb.align ?? 'center'}
          verticalAlign="middle"
          wrap="none"
        />
      ) : null}
    </Group>
  )
})

export function ElementNode({ el, b, v }: { el: BoardElement; b?: NodeBindings; v?: number }) {
  if (el.hidden) return null
  if (el.type === 'image') return <ImageNode el={el} b={b} />
  if (el.type === 'text') return <TextNode el={el} b={b} v={v} />
  return <StickerNode el={el} b={b} />
}

export interface Framing {
  width: number // output (logical) width
  height: number
  k: number // element scale
  ox: number // element offset
  oy: number
}

/** Board contents rendered into a logical frame. Background always fills the frame. */
export function BoardContent({ board, framing }: { board: Board; framing?: Framing }) {
  const v = useFontsVersion()
  const f = framing ?? { width: board.width, height: board.height, k: 1, ox: 0, oy: 0 }
  return (
    <>
      <BackgroundNodes bg={board.background} width={f.width} height={f.height} />
      <Group x={f.ox} y={f.oy} scaleX={f.k} scaleY={f.k} listening={false}>
        {board.elements.map((el) => (
          <ElementNode key={el.id + ':' + v} el={el} v={v} />
        ))}
      </Group>
    </>
  )
}

/** Non-interactive stage that renders a board at a given pixel width. */
export const StaticBoard = forwardRef<Konva.Stage, { board: Board; width: number; framing?: Framing }>(function StaticBoard({ board, width, framing }, ref) {
  const fw = framing?.width ?? board.width
  const fh = framing?.height ?? board.height
  const s = width / fw
  return (
    <Stage ref={ref} width={Math.round(width)} height={Math.round(fh * s)} scaleX={s} scaleY={s} listening={false}>
      <Layer listening={false} imageSmoothingEnabled>
        <Group clipX={0} clipY={0} clipWidth={fw} clipHeight={fh}>
          <BoardContent board={board} framing={framing} />
        </Group>
      </Layer>
    </Stage>
  )
})
