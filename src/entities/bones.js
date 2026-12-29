/** Thứ tự xương dùng chung cho bộ nung (tools/bake/human) và lúc chạy. */
const side = (s) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'HandThumb1', 'HandThumb2', 'HandThumb3', 'HandIndex1', 'HandIndex2', 'HandIndex3', 'HandMiddle1', 'HandMiddle2', 'HandMiddle3', 'HandRing1', 'HandRing2', 'HandRing3', 'HandPinky1', 'HandPinky2', 'HandPinky3', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => s + n);
export const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...side('Left'), ...side('Right')];
/** Ngăn màu của nhân vật: mỗi đỉnh chỉ nhớ số ngăn, màu thật do từng người tự chọn. */
export const SLOT = { skin: 0, top: 1, bottom: 2, shoes: 3, hair: 4, accent: 5, inner: 6, dark: 7, eye: 8, band: 9, metal: 10, leather: 11 };
export const EYE = [0.031, 1.661, 0.0795, 0.0138];
