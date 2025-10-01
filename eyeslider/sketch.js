let images = [];
let slider;

function preload() {
  // Load 10 images and store them in the array
  for (let i = 0; i < 10; i++) {
    let img = loadImage(`eye/${i}.jpg`); // Ensure file path matches your setup
    images.push(img);
  }
}

function setup() {
  createCanvas(500, 500);  // Adjust size as needed
  slider = createSlider(0, 9, 0);  // Slider for 10 images (0 to 9)
  slider.position(10, height + 20);  // Position below the canvas
  slider.style('width', '580px');  // Slider width
}

function draw() {
  background(255);
  let index = slider.value();

  // Calculate 20% of original size
  let newWidth = images[index].width * 0.1;
  let newHeight = images[index].height * 0.1;

  // Display the resized image
  image(images[index], 0, 0, newWidth, newHeight);
}
