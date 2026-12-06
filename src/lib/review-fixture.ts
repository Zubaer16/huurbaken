// Only these controlled, synthetic values may enter the shared reviewer dataset.
// The property type and locale remain selectable through the normal enquiry form.
export const reviewFixture = {
  name: 'Huurbaken Demo Owner',
  email: 'owner@example.com',
  phone: '',
  location: 'Leipzig (demo)',
  message: 'Fictional review enquiry.',
} as const

export function isReviewFixture(
  value: Record<keyof typeof reviewFixture, string>,
) {
  return Object.entries(reviewFixture).every(
    ([key, expected]) => value[key as keyof typeof reviewFixture] === expected,
  )
}
