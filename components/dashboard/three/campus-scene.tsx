'use client'

import {
  InteractiveGroup,
  Road,
  SelectionPad,
  StageBoard,
  Structure,
  type StructureKind,
  type StructureVariant,
} from './structures'
import { CampusEnvironment } from './campus-environment'
import { useSceneTheme, divisionSceneColor } from './scene-theme'

export type Signal = 'positive' | 'warning' | 'negative'

export interface CampusEntity {
  id: string
  name: string
  subtitle: string
  href: string
  kind: StructureKind
  /** Facility styling for factory-kind entities. */
  variant?: StructureVariant
  /** Ground position [x, 0, z] on the campus board. */
  position: [number, number, number]
  width: number
  depth: number
  height: number
  division?: string
  tone?: 'primary' | 'secondary'
  signal: Signal
  metrics: { label: string; value: string }[]
}

export interface CampusRoad {
  from: [number, number]
  to: [number, number]
}

export const CAMPUS_SIZE = 24

export function CampusScene({
  entities,
  roads,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
}: {
  entities: CampusEntity[]
  roads: CampusRoad[]
  hoveredId: string | null
  selectedId?: string | null
  onHover: (id: string | null) => void
  onSelect?: (entity: CampusEntity) => void
}) {
  const { palette } = useSceneTheme()

  return (
    <group>
      <StageBoard width={CAMPUS_SIZE} depth={CAMPUS_SIZE} gridStep={1.5} />

      {roads.map((road, index) => (
        <Road key={index} from={road.from} to={road.to} width={0.78} />
      ))}

      <CampusEnvironment roads={roads} />

      {entities.map((entity) => {
        const accent = entity.division
          ? divisionSceneColor(palette, entity.division)
          : entity.tone === 'secondary'
            ? palette.accent2
            : palette.accent
        const active = hoveredId === entity.id || selectedId === entity.id
        return (
          <InteractiveGroup
            key={entity.id}
            position={entity.position}
            active={active}
            lift={0.22}
            onHover={(hovering) => onHover(hovering ? entity.id : null)}
            onClick={onSelect ? () => onSelect(entity) : undefined}
          >
            <SelectionPad
              width={entity.width}
              depth={entity.depth}
              active={hoveredId === entity.id}
              color={accent}
            />
            <Structure
              kind={entity.kind}
              variant={entity.variant}
              width={entity.width}
              depth={entity.depth}
              height={entity.height}
              color={accent}
              beaconColor={palette[entity.signal]}
            />
          </InteractiveGroup>
        )
      })}
    </group>
  )
}
