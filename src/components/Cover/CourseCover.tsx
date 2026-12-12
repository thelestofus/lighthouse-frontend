import { useCoverImage } from '../../hooks/useCoverImage'
import { Cover } from './Cover'
import type { CoverRadius, CoverRatio } from './Cover'

export interface CourseCoverProps {
  course: { id: string; provider: string; cover?: string }
  ratio?: CoverRatio
  radius?: CoverRadius
}

export function CourseCover({ course, ratio, radius }: CourseCoverProps) {
  const image = useCoverImage(course.id, course.cover)
  return <Cover provider={course.provider} ratio={ratio} radius={radius} image={image} />
}
