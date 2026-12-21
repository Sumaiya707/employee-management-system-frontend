// Task status and priority names as people read them
// (the backend values are on the left: models/Task.js).

export const TASK_STATUS_LABELS = {
  assigned: 'Assigned',
  pending: 'Pending',
  ongoing: 'Ongoing',
  in_review: 'In Review',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

// The stages in the order of the work (cancelled is not a stage).
export const TASK_STAGES = ['assigned', 'pending', 'ongoing', 'in_review', 'completed']

export const TASK_PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}
