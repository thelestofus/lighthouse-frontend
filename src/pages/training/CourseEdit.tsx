import { useParams } from 'react-router'
import { CourseFormPage } from './CourseFormPage'

export default function CourseEdit() {
  const { courseId = '' } = useParams()
  return <CourseFormPage courseId={courseId} />
}
