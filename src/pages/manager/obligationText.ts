type Translate = (key: string, ...values: string[]) => string

const EXPLANATIONS: readonly (readonly [RegExp, string])[] = [
  [/^Entry date (\S+) \+ 30 days\. No IFCAM registration end exists for this course\.$/, 'Entry date {0} + 30 days. No IFCAM registration end exists for this course.'],
  [/^Mandatory assignment (\S+), assigned (\S+) with target date (\S+)\. Not completed on (\S+)\.$/, 'Mandatory assignment {0}, assigned {1} with target date {2}. Not completed on {3}.'],
  [
    /^Mandatory assignment (\S+), target date (\S+)\. It is inside the 15-day warning window, so At Risk until (\S+) and Non-Compliant from (\S+)\.$/,
    'Mandatory assignment {0}, target date {1}. It is inside the 15-day warning window, so At Risk until {2} and Non-Compliant from {3}.',
  ],
  [/^Mandatory assignment (\S+), target date (\S+)\. Outside the 15-day warning window, so Compliant\.$/, 'Mandatory assignment {0}, target date {1}. Outside the 15-day warning window, so Compliant.'],
  [/^First completion in IFCAM on (\S+), before the registration end (\S+)\.$/, 'First completion in IFCAM on {0}, before the registration end {1}.'],
  [
    /^Entry date (\S+) \+ 30 days\. It is inside the 15-day warning window, so At Risk until (\S+) and Non-Compliant from (\S+)\.$/,
    'Entry date {0} + 30 days. It is inside the 15-day warning window, so At Risk until {1} and Non-Compliant from {2}.',
  ],
  [/^IFCAM registration ends on (\S+)\. Not completed yet, so it is not overdue on (\S+)\.$/, 'IFCAM registration ends on {0}. Not completed yet, so it is not overdue on {1}.'],
  [/^Mandatory assignment with target date (\S+)\. Not completed on (\S+)\.$/, 'Mandatory assignment with target date {0}. Not completed on {1}.'],
  [/^Mandatory assignment, target date (\S+)\. It is inside the (\S+)\-day warning window, so At Risk until (\S+) and Non\-Compliant from (\S+)\.$/, 'Mandatory assignment, target date {0}. It is inside the {1}-day warning window, so At Risk until {2} and Non-Compliant from {3}.'],
  [/^Mandatory assignment, target date (\S+)\. Outside the (\S+)\-day warning window, so Compliant\.$/, 'Mandatory assignment, target date {0}. Outside the {1}-day warning window, so Compliant.'],
  [/^Certificate expires on (\S+)\. Outside the (\S+)\-day warning window, so Compliant\.$/, 'Certificate expires on {0}. Outside the {1}-day warning window, so Compliant.'],
  [/^Certificate expires on (\S+)\. It is inside the (\S+)\-day warning window, so At Risk until (\S+) and Non\-Compliant from (\S+)\.$/, 'Certificate expires on {0}. It is inside the {1}-day warning window, so At Risk until {2} and Non-Compliant from {3}.'],
  [/^Certificate expired on (\S+)\. Not renewed on (\S+)\.$/, 'Certificate expired on {0}. Not renewed on {1}.'],
  [/^IFCAM registration ended on (\S+)\. No first completion exists in the IFCAM extract\.$/, 'IFCAM registration ended on {0}. No first completion exists in the IFCAM extract.'],
]

const SOURCES: readonly (readonly [RegExp, string])[] = [
  [/^HR file, entry date of (.+) · PIFOR_Course_Mapping\.csv, initial deadline 30 days$/, 'HR file, entry date of {0} · PIFOR_Course_Mapping.csv, initial deadline 30 days'],
  [/^Training_Assignments\.csv, (\S+) · Warning window for courses under 20 h: 15 days$/, 'Training_Assignments.csv, {0} · Warning window for courses under 20 h: 15 days'],
  [/^IFCAM extract, (.+)$/, 'IFCAM extract, {0}'],
]

function translateWith(rules: readonly (readonly [RegExp, string])[], text: string, t: Translate): string {
  for (const [pattern, key] of rules) {
    const match = pattern.exec(text)
    if (match) return t(key, ...match.slice(1))
  }
  return text
}

export function translateExplanation(text: string, t: Translate): string {
  return translateWith(EXPLANATIONS, text, t)
}

export function translateSource(text: string, t: Translate): string {
  return translateWith(SOURCES, text, t)
}
