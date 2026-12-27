// The parts of a typical Gothic cathedral. The number is the position in this list: Artem and Claude use it to point at a part,
// so never reorder; add new parts at the end.
// ours = what New Gen UI places there. state: decided | idea | free
const p = (id, group, en, uk, what, state = 'free', ours = 'Free. Nothing is placed here yet.') => ({ id, group, en, uk, what, state, ours });

export const GROUPS = { front: 'Front', space: 'Spaces', wall: 'Wall', support: 'Supports' };
// Sides of the building. The altar traditionally points east, so the main front (+z) is west.
// from = edge of the building, to = place of the letter on the ground [x, z]
export const SIDES = [
  { en: 'W', uk: 'Зх', from: [0, 15.2], to: [0, 18.4] },
  { en: 'E', uk: 'Сх', from: [0, -17.6], to: [0, -20.2] },
  { en: 'S', uk: 'Пд', from: [10.2, -0.5], to: [13, -0.5] },
  { en: 'N', uk: 'Пн', from: [-10.2, -0.5], to: [-13, -0.5] },
];
// Levels of the building from bottom to top, shown in the Basic view. Everything else stands on the floor, level 1
export const LEVELS = { crypt: -1, foundation: 0, triforium: 2, clerestory: 3, vault: 4 };
// Parts that act as one thing are one element (Artem, 2026-12-27): small part -> the element it belongs to.
// The small parts stay in the list below, so all numbers stay the same, but they get no label of their own.
export const MERGED = {
  buttress: 'flyer', pinnacle: 'flyer',
  rib: 'vault', keystone: 'vault',
  tracery: 'clerestory',
  spire: 'roof',
  portal: 'facade', tower: 'facade',
  altar: 'choir',
};
export const PARTS = [
  p('facade', 'front', 'Main front', 'Головний фасад', 'The main face of the building, where people arrive, with the doors and two towers.', 'decided', 'The one surface that holds all data inputs.'),
  p('portal', 'front', 'Portal', 'Портал', 'The large entrance door, inside a deep pointed arch.'),
  p('rose', 'front', 'Rose window', 'Вікно-роза', 'The large round window with a pattern that grows from the centre.', 'decided', 'Quick overview: what the project consists of. One window = one project part.'),
  p('tower', 'front', 'Tower', 'Вежа', 'Two tall towers frame the front. They hold the bells.'),
  p('gable', 'front', 'Gable', 'Щипець', 'The triangle that closes the end of the roof. The one on the main front is the most visible place of the building.', 'idea', 'Idea: the title or the logo of the project.'),
  p('roof', 'front', 'Roof', 'Дах', 'The steep outer roof with the spire. It protects the stone vault below.'),
  p('spire', 'front', 'Spire', 'Шпиль', 'The thin point above the crossing, the highest part.'),
  p('nave', 'space', 'Nave', 'Центральна нава', 'The long, high main space from the front to the crossing.', 'decided', 'The line of processing: modules stand one after another.'),
  p('aisle', 'space', 'Side aisle', 'Бічна нава', 'Lower spaces along both sides of the nave.'),
  p('transept', 'space', 'Transept', 'Трансепт', 'The cross arm. It gives the plan the shape of a cross.', 'idea', 'Idea, not confirmed: data that needs a person steps aside here (variant 1.9).'),
  p('crossing', 'space', 'Crossing', 'Середохрестя', 'The square where the nave and the transept meet.'),
  p('choir', 'space', 'Choir', 'Хор', 'The space between the crossing and the apse, for priests and singers. The altar stands here.'),
  p('apse', 'space', 'Apse', 'Апсида', 'The half-round end of the main space.', 'idea', 'Idea, not confirmed: the result is collected here (variant 1.8).'),
  p('ambulatory', 'space', 'Ambulatory', 'Деамбулаторій', 'The path that goes around the choir and the apse.'),
  p('chapel', 'space', 'Chapel', 'Капела', 'Small separate rooms around the ambulatory.'),
  p('altar', 'space', 'Altar', 'Вівтар', 'The most important point inside. The whole building leads to it.'),
  p('bay', 'wall', 'Bay', 'Травея', 'One repeated unit: the space between two pairs of columns. A nave is a row of bays.'),
  p('column', 'wall', 'Column (pier)', 'Колона (стовп)', 'Carries the arches and the vault.', 'decided', 'Navigation: one column = one project part. A click moves the camera to it.'),
  p('arcade', 'wall', 'Arcade', 'Аркада', 'Level 1 of the wall: the row of large arches between the nave and the side aisle.'),
  p('triforium', 'wall', 'Triforium', 'Трифорій', 'Level 2 of the wall: a narrow gallery with small arches.', 'idea', 'Idea: people as simple sculptures stand on the levels of the wall.'),
  p('clerestory', 'wall', 'Clerestory', 'Клересторій', 'Level 3 of the wall: the row of high windows that lets the light in.'),
  p('window', 'wall', 'Lancet window', 'Стрілчасте вікно', 'A tall, narrow window with a pointed top.', 'decided', 'Data input: one window = one data source. In our model they stand in the main front.'),
  p('tracery', 'wall', 'Tracery', 'Масверк', 'The thin stone pattern that divides a window and holds the glass.'),
  p('rib', 'wall', 'Rib', 'Нервюра', 'Stone arches that carry the vault, like bones.'),
  p('vault', 'wall', 'Vault', 'Склепіння', 'The curved stone ceiling, carried by stone ribs that meet in a keystone.'),
  p('keystone', 'wall', 'Keystone', 'Замковий камінь', 'The last stone at the top, where the ribs meet. It locks them together.'),
  p('flyer', 'support', 'Flying buttress', 'Аркбутан', 'The outside support: a half arch takes the push of the vault and leads it to a heavy pier with a small pointed top.', 'decided', 'Third-party services: they stand outside and support the project.'),
  p('buttress', 'support', 'Buttress', 'Контрфорс', 'The heavy pier outside that the flying buttress leans on.', 'decided', 'Part of the flying buttress: a third-party service.'),
  p('pinnacle', 'support', 'Pinnacle', 'Пінакль', 'The small pointed top on a buttress. Its weight makes the buttress stable.'),
  p('foundation', 'support', 'Foundation', 'Фундамент', 'Carries everything. Mostly hidden under the ground.', 'decided', 'The base structure and all project settings.'),
  p('crypt', 'support', 'Crypt', 'Крипта', 'A room under the choir.'),
];
