// 調色盤：繪圖模組只說「這個形狀屬於哪個色階」，實際顏色在這裡決定。
// 之後加墨水屏，只要多一組 2～3 色的調色盤。
//   valve  主體底色      alt    第二底色（分區）
//   ink    線條與孔洞    accent 重點色（突起、珠串）
//   label  圖下姓名文字（印在白底或透明底上，一律用深色）

export const PALETTES = [
  { name: '青苔', valve: '#e9f4e6', alt: '#b7dcc0', ink: '#1f4d3a', accent: '#e07a5f', label: '#1f4d3a' },
  { name: '琥珀', valve: '#fcf0d6', alt: '#f1c878', ink: '#5a3a12', accent: '#2a9d8f', label: '#5a3a12' },
  { name: '湖水', valve: '#e4f2f9', alt: '#9fcfe6', ink: '#12395b', accent: '#f4a261', label: '#12395b' },
  { name: '珊瑚', valve: '#fde9e4', alt: '#f3b2a5', ink: '#6b2230', accent: '#3d7ea6', label: '#6b2230' },
  { name: '薰衣草', valve: '#f0ebf8', alt: '#c9b9ea', ink: '#35265e', accent: '#e3a92f', label: '#35265e' },
  { name: '石灰岩', valve: '#f5f2ea', alt: '#d8cfbb', ink: '#3b3a36', accent: '#c8553d', label: '#3b3a36' },
  { name: '暗視野・金', valve: '#15213b', alt: '#26395f', ink: '#f6d58e', accent: '#f28f3b', label: '#15213b' },
  { name: '暗視野・青', valve: '#0f2b2b', alt: '#1b4542', ink: '#9ff0d8', accent: '#f6a6b2', label: '#0f2b2b' },
];
