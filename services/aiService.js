export const MOCK_PROFILE = {
  firstName: 'Parag',
  lastName: 'Patwa',
  email: 'paragpatwa10@gmail.com',
  phone: '8770072967',
  linkedin: 'https://linkedin.com/in/paragpatwa',
  github: 'https://github.com/paragpatwa',
  skills: ['React', 'Node.js', 'JavaScript'],
  experienceSummary: 'Full Stack Developer with experience in MERN stack development.'
};

export async function parseResume() {
  return { ...MOCK_PROFILE, skills: [...MOCK_PROFILE.skills] };
}
