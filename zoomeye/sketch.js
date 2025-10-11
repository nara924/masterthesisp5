let capture;
let poseNet;
let pose;
let images = [];

let currentIndex = 0;
let targetIndex = 0;
let alpha = 255;
let fading = false;

const canvasWidth = 480;
const canvasHeight = 574;

let smoothedEyeDist = 0;
let smoothingFactor = 0.2;

let lastDetectionTime = 0;
let idleTimeout = 10000; // 10 seconds

const instructionText = "Move closer or further to explore the portrait";

function preload() {
  for (let i = 1; i <= 4; i++) {
    images.push(loadImage(`img${i}.jpg`));
  }
}

function setup() {
  createCanvas(canvasWidth, canvasHeight);
  capture = createCapture(VIDEO);
  capture.size(canvasWidth, canvasHeight);
  capture.hide();

  poseNet = ml5.poseNet(capture, modelLoaded);
  poseNet.on('pose', gotPoses);

  textFont('Helvetica');
}

function modelLoaded() {
  console.log('Model ready');
}

function gotPoses(poses) {
  if (poses.length > 0) {
    let maxDist = 0;
    let selected = null;

    for (let p of poses) {
      let left = p.pose.leftEye;
      let right = p.pose.rightEye;
      if (left.confidence > 0.5 && right.confidence > 0.5) {
        let d = dist(left.x, left.y, right.x, right.y);
        if (d > maxDist) {
          maxDist = d;
          selected = p.pose;
        }
      }
    }

    if (selected) {
      pose = selected;
      lastDetectionTime = millis();
    }
  }
}

function draw() {
  background(0);

  // Idle mode
  if (millis() - lastDetectionTime > idleTimeout) {
    fill(255);
    textSize(20);
    textAlign(CENTER, CENTER);
    text("Step in front of the camera to begin", width / 2, height / 2);
    return;
  }

  if (pose && pose.leftEye && pose.rightEye) {
    let eyeDist = dist(pose.leftEye.x, pose.leftEye.y, pose.rightEye.x, pose.rightEye.y);
    smoothedEyeDist = lerp(smoothedEyeDist, eyeDist, smoothingFactor);

    // Determine which image should be shown
    if (smoothedEyeDist > 120) {
      targetIndex = 0;
    } else if (smoothedEyeDist > 90) {
      targetIndex = 1;
    } else if (smoothedEyeDist > 60) {
      targetIndex = 2;
    } else {
      targetIndex = 3;
    }

    // Trigger fade if the target image changes
    if (targetIndex !== currentIndex && !fading) {
      fading = true;
      alpha = 0;
    }

    imageMode(CENTER);
    image(images[currentIndex], width / 2, height / 2, canvasWidth, canvasHeight);

    if (fading) {
      alpha += 10;
      if (alpha >= 255) {
        alpha = 255;
        fading = false;
        currentIndex = targetIndex;
      }

      // Only fade in the target image on top
      tint(255, alpha);
      image(images[targetIndex], width / 2, height / 2, canvasWidth, canvasHeight);
      noTint();
    }

    // Instruction text (constant)
    fill(255);
    noStroke();
    textSize(16);
    textAlign(CENTER);
    text(instructionText, width / 2, height - 30);
  }
}
