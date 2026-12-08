// Focus Zoo phase 1: approved three-axis rules. Display order is not a score.
export const axes = Object.freeze([[0, 4, 6], [1, 3, 8], [2, 5, 7]].map(Object.freeze));
export const animalIds = Object.freeze(['squirrel','swallow','owl','fox','beaver','otter','elephant','whale']);
export const routineTipIds = Object.freeze(['start','noise','resume','none']);
export function displayOrder(index) {
  if (!Number.isInteger(index) || index < 0 || index > 9) throw new RangeError('Invalid question');
  return index === 9 ? [...routineTipIds] : index % 2 ? ['b','a'] : ['a','b'];
}
export function resultFor(answers) {
  if (!Array.isArray(answers) || answers.length !== 10 ||
      !Array.from({length:9}, (_, i) => answers[i]).every(answer => answer === 'a' || answer === 'b') ||
      !routineTipIds.includes(answers[9])) throw new TypeError('Ten completed answers are required');
  const counts = axes.map(axis => axis.filter(index => answers[index] === 'b').length);
  const flags = counts.map(count => Number(count >= 2));
  return { id: animalIds[flags[0]*4 + flags[1]*2 + flags[2]], flexible: counts.some(count => count === 1 || count === 2), tip: answers[9] };
}
