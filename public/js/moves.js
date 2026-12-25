/** The exercises. Everything that differs between them, apart from how they are counted (counter.js) and called (lines.js). */
const STAND = 'Put the camera at about waist height, two to three metres away, so it sees you from head to toe.';
export const MOVES = {
  pushups: { title: 'Push-ups', one: 'push-up', many: 'push-ups', first: 10, prop: 'the floor', dots: [13, 14, 15, 16],
    far: 'Move back so your arms and hips are in view', side: 'Get into push-up position, side-on to the camera', ready: 'Straighten your arms to begin',
    help: 'Put the camera on the floor or a low stool, about two metres away, so it sees you from the side.' },
  squats: { title: 'Squats', one: 'squat', many: 'squats', first: 10, prop: 'the invisible chair', dots: [25, 26, 27, 28],
    far: 'Move back so your whole body is in view', side: 'Stand up tall with your feet apart', ready: 'Stand tall and hold still to begin', help: `${STAND} Turn a little to one side.` },
  lunges: { title: 'Lunges', one: 'lunge', many: 'lunges', first: 10, prop: 'the carpet', dots: [25, 26, 27, 28],
    far: 'Move back so your whole body is in view', side: 'Stand side-on to the camera, with room to step', ready: 'Stand tall and hold still to begin', help: `${STAND} Stand side-on.` },
  situps: { title: 'Sit-ups', one: 'sit-up', many: 'sit-ups', first: 10, prop: 'the pillow', dots: [11, 12, 23, 24],
    far: 'Move back so your shoulders, hips and knees are in view', side: 'Lie on your back, side-on to the camera, knees bent', ready: 'Lie all the way back to begin',
    help: 'Put the camera on the floor or a low stool, about two metres away, so it sees you from the side.' },
  jacks: { title: 'Jumping jacks', short: 'Jacks', one: 'jack', many: 'jacks', first: 20, prop: 'the ceiling', dots: [15, 16, 27, 28],
    far: 'Move back so your whole body is in view', side: 'Stand up, facing the camera', ready: 'Arms down, feet together, and hold still to begin', help: `${STAND} Face it.` },
};
export const moveOf = (m) => Object.hasOwn(MOVES, m) ? m : 'pushups';
