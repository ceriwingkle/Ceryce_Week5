/* DN1010 Experimental Interaction, Ashley Hi 2026
 * Week 5 - Computer Vision
 * Webcam Drawing
 */

var camera;
var prevImg;
var currImg;
var diffImg;
var spotImg;
var threshold = 0.5; // *** change sensitivity (decimal between 0 - 1)
var grid;
var boxWidth = 0;
var boxHeight = 0;
var sliderMode;
var sliderPixelSize;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  
  //webcam setup
  camera = createCapture(VIDEO, { flipped: true });
  camera.size(640, 480);
  camera.hide();
  noStroke();
  textSize(18);
  pixelDensity(1);
 

  // setup for sliders
  sliderMode = createSlider(0, 2, 0, 1);
  sliderMode.position(668, 70);
  sliderMode.style("width", "240px");

  sliderPixelSize = createSlider(2, 20, 8);
  sliderPixelSize.position(668, 140);
  sliderPixelSize.style("width", "240px");

  sliderShape = createSlider(0, 3, 0, 1);
  sliderShape.position(668, 210);
  sliderShape.style("width", "240px");


  grid = new Grid(1280, 720);
}
let scaleX = 1280 / camera.width;
let scaleY = 720 / camera.height;

function draw() {
  background(120);
  image(camera, 0, 0, 1280, 720);
  camera.loadPixels();

  var smallW = camera.width / 4;
  var smallH = camera.height / 4;

  currImg = createImage(smallW, smallH);
  currImg.copy(camera, 0, 0, camera.width, camera.height, 0, 0, smallW, smallH);
  currImg.filter("gray");
  currImg.filter("blur", 2);

  diffImg = createImage(smallW, smallH);

  spotImg = createImage(smallW / 2, smallH / 2);
  spotImg.copy(
    camera,
    0,
    0,
    camera.width,
    camera.height,
    0,
    0,
    smallW / 2,
    smallH / 2
  );
  spotImg.filter("gray");

  if (typeof prevImg !== "undefined") {
    currImg.loadPixels();
    prevImg.loadPixels();
    diffImg.loadPixels();
    spotImg.loadPixels();

    for (var x = 0; x < currImg.width; x += 1) {
      for (var y = 0; y < currImg.height; y += 1) {
        let index = (x + y * currImg.width) * 4;
        var redCurr = currImg.pixels[index];
        var redPrev = prevImg.pixels[index];
        var d = abs(redCurr - redPrev);

        diffImg.pixels[index + 0] = d;
        diffImg.pixels[index + 1] = d;
        diffImg.pixels[index + 2] = d;
        diffImg.pixels[index + 3] = 255;
      }
    }

    diffImg.updatePixels();
  }

  prevImg = createImage(smallW, smallH);
  prevImg.copy(
    currImg,
    0,
    0,
    currImg.width,
    currImg.height,
    0,
    0,
    smallW,
    smallH
  );

  diffImg.filter("threshold", threshold);

  image(currImg, 1280, 0);
  image(diffImg, 1280, currImg.height);

  grid.update(diffImg);
  // contain slider values in a variable
  var valMode = sliderMode.value();
  var valPixelSize = sliderPixelSize.value();
  var valShape = sliderShape.value();

  // set pixel size to pixel slider value
  boxHeight = max(1, valPixelSize);
  boxWidth = max(1, valPixelSize);

  // find total value to average for pixel binning
  var tot = boxWidth * boxHeight;

  for (let x = 0; x < camera.width; x += boxWidth) {
    for (let y = 0; y < camera.height; y += boxHeight) {
      // pixel binning
      var red = 0,
        green = 0,
        blue = 0;

      for (let i = 0; i < boxWidth; i++) {
        for (let j = 0; j < boxHeight; j++) {
          var index = (x + i + (y + j) * camera.width) * 4;

          red += camera.pixels[index + 0];
          green += camera.pixels[index + 1];
          blue += camera.pixels[index + 2];
        }
      }

      // cases for mode slider
      // original
      if (valMode == 0) {
        fill(color(red / tot, green / tot, blue / tot));
      }
      // 8 bit
      else if (valMode == 1) {
        fill(replace8bit(color(red / tot, green / tot, blue / tot)));
      }
      // 4 bit
      else if (valMode == 2) {
        fill(replace4bit(color(red / tot, green / tot, blue / tot)));
      }

      // cases for shape slider
      // square
      if (valShape == 0) {
        rect(
         x * scaleX,
         y * scaleY,
         boxWidth * scaleX,
         boxHeight * scaleY
        );

      }
      // lines
      else if (valShape == 1) {
        rect(
  x * scaleX,
  0,
  boxWidth * scaleX,
  720
);

      }
      // spaced lines
      else if (valShape == 2) {
        rect(
  x * scaleX,
  y * scaleY,
  1280,
  boxHeight * 0.6 * scaleY
);

      }
      // square with outline on brighter pixels
      else if (valShape == 3) {
        if (red / tot > 150 && green / tot > 150 && blue / tot > 150) {
          push();
          stroke(255);
          strokeWeight(3);
          rect(x, y, boxWidth, boxHeight);
          pop();
        } else {
          rect(x, y, boxWidth, boxHeight);
        }
      }
    }
}
  
}

function mousePressed() {
  threshold = map(mouseX, 0, 1280, 0, 1);
  console.log(threshold);
}

var Grid = function (_w, _h) {
  this.diffImg = 0;
  this.noteWidth = 10; // *** change spacing between each point
  this.worldWidth = _w;
  this.worldHeight = _h;
  this.numOfNotesX = int(this.worldWidth / this.noteWidth);
  this.numOfNotesY = int(this.worldHeight / this.noteWidth);
  this.arrayLength = this.numOfNotesX * this.numOfNotesY;
  this.noteStates = [];
  this.noteStates = new Array(this.arrayLength).fill(0);
  this.colorArray = [];
  console.log(this);
  console.log(_w, _h);

  for (var i = 0; i < this.arrayLength; i++) {
    this.colorArray.push(
      //color(255, 72, 235, 150) // *** set colours of the points
      lerpColor(color(250, 116, 239, 100), color(116, 250, 247, 150), 0.0009 * i)
    );
  }

  this.update = function (_img) {
    this.diffImg = _img;
    this.diffImg.loadPixels();

    for (var x = 0; x < this.diffImg.width; x += 1) {
      for (var y = 0; y < this.diffImg.height; y += 1) {
        var index = (x + y * this.diffImg.width) * 4;
        var state = diffImg.pixels[index + 0];

        if (state == 255) {
          var screenX = map(x, 0, this.diffImg.width, 0, this.worldWidth);
          var screenY = map(y, 0, this.diffImg.height, 0, this.worldHeight);
          var noteIndexX = int(screenX / this.noteWidth);
          var noteIndexY = int(screenY / this.noteWidth);
          var noteIndex = noteIndexX + noteIndexY * this.numOfNotesX;
          this.noteStates[noteIndex] = 1;
        }
      }
    }

    for (var i = 0; i < this.arrayLength; i++) {
      this.noteStates[i] -= 0.5; // *** set how long points take to disappear (decimal between 0 - 1)
      this.noteStates[i] = constrain(this.noteStates[i], 0, 1);
    }

    this.draw();
  };

  this.draw = function () {
    push();
    noStroke();
    for (var x = 0; x < this.numOfNotesX / 2; x++) {
      for (var y = 0; y < this.numOfNotesY / 2; y++) {
        var posX = this.noteWidth / 2 + 2 * x * this.noteWidth;
        var posY = this.noteWidth / 2 + 2 * y * this.noteWidth;
        var noteIndex = x + y * this.numOfNotesX;

        if (this.noteStates[noteIndex] > 0) {
          fill(this.colorArray[noteIndex]);
          let scaleX = 1280 / camera.width;
let scaleY = 720 / camera.height;

ellipse(
  posX * scaleX,
  posY * scaleY,
  camera.width / 20 * scaleX,
  camera.height / 20 * scaleY
);

        }
      }
    }
    pop();
  };
};



function replace8bit(c) {
  var r = int(red(c) / (255 / 8)) * (255 / 8);
  var g = int(green(c) / (255 / 8)) * (255 / 8);
  var b = int(blue(c) / (255 / 4)) * (255 / 4);

  let myColour = color(r, g, b);
  return myColour;
}

function replace4bit(c) {
  var colors = [
    color("#000000"), //black
    color("#555555"), // gray
    color("#0000AA"), // blue
    color("#5555FF"), // light blue
    color("#00AA00"), // green
    color("#55FF55"), // light green
    color("#00AAAA"), // cyan
    color("#55FFFF"), // light cyan
    color("#AA0000"), // red
    color("#FF5555"), // light red
    color("#AA00AA"), // magenta
    color("#FF55FF"), // light magenta
    color(170, 85, 0), // brown // #AA5500
    color("#FFFF55"), // yellow
    color("#AAAAAA"), // light grey
    color("#FFFFFF"), // white (high intensity)
  ];

  // find smallest difference between pixel and colour in colours array
  var smallestDist = null;
  var smallestIndex = 0;

  for (var i = 0; i < colors.length; i++) {
    var d =
      Math.pow(0.3 * (red(c) - red(colors[i])), 2) +
      Math.pow(0.59 * (green(c) - green(colors[i])), 2) +
      Math.pow(0.11 * (blue(c) - blue(colors[i])), 2);

    if (smallestDist == null || d < smallestDist) {
      smallestDist = d;
      smallestIndex = i;
    }
  }

  return colors[smallestIndex];
}
