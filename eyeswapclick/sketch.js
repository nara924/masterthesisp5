let img;
let selectedNum = '1';
let selectedLetter = 'A';
let hoverNum = '';
let hoverLetter = '';
let btn1, btn2, btnA, btnB;

function preload() {
  img1a = loadImage('image1a.jpg');
  img1b = loadImage('image1b.jpg');
  img2a = loadImage('image2a.jpg');
  img2b = loadImage('image2b.jpg');
}

function setup() {
  createCanvas(650, 650);
  img = img1a; // Default image
  
  // Number selection buttons
  btn1 = createButton('Classical art');
  btn1.position(50, 20);
  btn1.mousePressed(() => selectNum('1'));
  btn1.mouseOver(() => hoverNum = '1');
  btn1.mouseOut(() => hoverNum = '');
  
  btn2 = createButton('Kawaiified art');
  btn2.position(150, 20);
  btn2.mousePressed(() => selectNum('2'));
  btn2.mouseOver(() => hoverNum = '2');
  btn2.mouseOut(() => hoverNum = '');
  
  // Letter selection buttons
  btnA = createButton('Classical eye');
  btnA.position(530, 300);
  btnA.mousePressed(() => selectLetter('A'));
  btnA.mouseOver(() => hoverLetter = 'A');
  btnA.mouseOut(() => hoverLetter = '');
  
  btnB = createButton('Kawaii eye');
  btnB.position(530, 350);
  btnB.mousePressed(() => selectLetter('B'));
  btnB.mouseOver(() => hoverLetter = 'B');
  btnB.mouseOut(() => hoverLetter = '');
  
  updateButtonStyles();
}

function draw() {
  background(220);
  let displayNum = hoverNum || selectedNum;
  let displayLetter = hoverLetter || selectedLetter;
  updateDisplayImage(displayNum, displayLetter);
  image(img, 50, 50, 464, 550);
}

function selectNum(num) {
  selectedNum = num;
  updateImage();
  updateButtonStyles();
}

function selectLetter(letter) {
  selectedLetter = letter;
  updateImage();
  updateButtonStyles();
}

function updateImage() {
  updateDisplayImage(selectedNum, selectedLetter);
}

function updateDisplayImage(num, letter) {
  if (num === '1' && letter === 'A') {
    img = img1a;
  } else if (num === '1' && letter === 'B') {
    img = img1b;
  } else if (num === '2' && letter === 'A') {
    img = img2a;
  } else if (num === '2' && letter === 'B') {
    img = img2b;
  }
}

function updateButtonStyles() {
  btn1.style('background-color', selectedNum === '1' ? 'lightblue' : 'white');
  btn2.style('background-color', selectedNum === '2' ? 'lightblue' : 'white');
  btnA.style('background-color', selectedLetter === 'A' ? 'lightblue' : 'white');
  btnB.style('background-color', selectedLetter === 'B' ? 'lightblue' : 'white');
}
