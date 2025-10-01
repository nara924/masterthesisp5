let img3, img4;
let revealedAreas = [];  // Array to store revealed positions and their opacity
let animationActive = true;  // Flag to control animation state
let circleSize = 10;  // Initial circle size
let growing = true;  // Flag to control whether the circle is growing or shrinking
let circleVisible = true;  // New flag to control visibility of the animation

function preload() {
  // Load both images
  img3 = loadImage('image1a2.jpg');  // Main image
  img4 = loadImage('image1b2.jpg');  // Image to reveal on hover
}

function setup() {
  createCanvas(414, 500);  // Set canvas size to 500x623
}

function draw() {
  background(220);  // Light gray background

  // Display image3 as the main image, covering the whole canvas
  image(img3, 0, 0, width, height);

  // If the circle animation is active, draw the growing/shrinking circle with text
  if (circleVisible) {
    drawAnimatedCircle();
  }

  // Size of the circular reveal (smaller, around 30px)
  let revealSize = 30;

  // Add current mouse position as a new revealed area with full opacity (255)
  revealedAreas.push({x: mouseX, y: mouseY, opacity: 255});

  // Loop through all revealed areas to display them
  for (let i = revealedAreas.length - 1; i >= 0; i--) {
    let area = revealedAreas[i];

    // Reduce opacity over time (fading effect)
    area.opacity -= 2;  // Adjust this value to control fade speed

    // If the area is still visible, draw it
    if (area.opacity > 0) {
      // Set the transparency for the current revealed area
      tint(255, area.opacity);

      // Draw the corresponding part of image4 within the circle at the area position
      image(img4, area.x - revealSize / 2, area.y - revealSize / 2, revealSize, revealSize,
            area.x - revealSize / 2, area.y - revealSize / 2, revealSize, revealSize);
    } else {
      // Remove the area if it's fully faded
      revealedAreas.splice(i, 1);
    }
  }

  // Reset tint to default
  noTint();
}

// Function to draw the animated circle with the text "pet me"
function drawAnimatedCircle() {
  // Set the circle's position at the center of the canvas
  let circleX = width / 2;
  let circleY = height / 2;

  // Update the circle size (growing and shrinking)
  if (growing) {
    circleSize += 0.5;  // Increase the size
    if (circleSize >= 50) {
      growing = false;  // Start shrinking when it reaches 50px
    }
  } else {
    circleSize -= 0.5;  // Decrease the size
    if (circleSize <= 30) {
      growing = true;  // Start growing again when it reaches 30px
    }
  }

  // Draw the circle with 30% black opacity
  fill(0, 0, 0, 77);  // 30% black opacity
  ellipse(circleX, circleY, circleSize, circleSize);

  // Draw the text "pet me" in the center of the circle
  fill(255);  // White text
  textAlign(CENTER, CENTER);
  textSize(16);
  text("pet me", circleX, circleY);
}

// Detect mouse hover and stop/start animation
function mouseMoved() {
  // Stop the animation and hide the circle when the mouse moves
  circleVisible = false;  // This will hide the animation once the mouse starts moving
}

// Reset the circle animation only when needed (this will ensure it doesn't reappear)
function resetAnimation() {
  // Only reset the animation if necessary
  circleVisible = true;
  circleSize = 30;  // Reset the size of the circle to the initial size
  growing = true;  // Start growing again
}
