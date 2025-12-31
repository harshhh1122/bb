const socket = io();

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const toolSelect = document.getElementById("tool");
const colorInput = document.getElementById("color");
const sizeInput = document.getElementById("size");
const clearBtn = document.getElementById("clear");
const undoBtn = document.getElementById("undo");
const redoBtn = document.getElementById("redo");
const saveBtn = document.getElementById("save");
const loadBtn = document.getElementById("load");
const downloadBtn = document.getElementById("download");

let drawing = false;
let startX = 0;
let startY = 0;
let prevX = 0;
let prevY = 0;

let tool = "pencil";

ctx.lineCap = "round";
function drawLine(x1, y1, x2, y2, color, size, emit) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (emit) {
    socket.emit("draw", { x1, y1, x2, y2, color, size });
  }
}


// ===== UNDO / REDO STACKS =====
let undoStack = [];
let redoStack = [];

function saveState() {
  undoStack.push(canvas.toDataURL());
  redoStack = [];
}

// ===== TOOL CHANGE =====
toolSelect.addEventListener("change", () => {
  tool = toolSelect.value;
});

// ===== MOUSE EVENTS =====
canvas.addEventListener("mousedown", (e) => {
  drawing = true;
  startX = e.clientX;
  startY = e.clientY;
  prevX = startX;
  prevY = startY;

  if (tool === "pencil" || tool === "eraser") {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
  }
});

canvas.addEventListener("mouseup", (e) => {
  if (!drawing) return;
  drawing = false;

  const x = e.clientX;
  const y = e.clientY;

  ctx.strokeStyle = tool === "eraser" ? "white" : colorInput.value;
  ctx.lineWidth = sizeInput.value;

  if (tool === "line") {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  if (tool === "rect") {
    ctx.strokeRect(startX, startY, x - startX, y - startY);
  }

  if (tool === "circle") {
    ctx.beginPath();
    const radius = Math.sqrt(
      Math.pow(x - startX, 2) + Math.pow(y - startY, 2)
    );
    ctx.arc(startX, startY, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.beginPath();
  saveState();
});

canvas.addEventListener("mousemove", (e) => {
  if (!drawing) return;

  if (tool === "pencil" || tool === "eraser") {
    const x = e.clientX;
    const y = e.clientY;

    const color = tool === "eraser" ? "white" : colorInput.value;
    const size = sizeInput.value;

    drawLine(prevX, prevY, x, y, color, size, true);

    prevX = x;
    prevY = y;
  }
});


// ===== UNDO =====
undoBtn.addEventListener("click", () => {
  if (undoStack.length === 0) return;

  redoStack.push(canvas.toDataURL());
  const img = new Image();
  img.src = undoStack.pop();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };
});

// ===== REDO =====
redoBtn.addEventListener("click", () => {
  if (redoStack.length === 0) return;

  undoStack.push(canvas.toDataURL());
  const img = new Image();
  img.src = redoStack.pop();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };
});

// ===== CLEAR =====
clearBtn.addEventListener("click", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  saveState();
  socket.emit("clear");
});

socket.on("clear", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});


// ===== SAVE =====
saveBtn.addEventListener("click", () => {
  localStorage.setItem("whiteboard", canvas.toDataURL());
  alert("Board saved");
});

// ===== LOAD =====
loadBtn.addEventListener("click", () => {
  const data = localStorage.getItem("whiteboard");
  if (!data) return alert("No saved board");

  const img = new Image();
  img.src = data;
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };
});

// ===== DOWNLOAD =====
downloadBtn.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "whiteboard.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

// ===== RESIZE =====
window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
socket.on("draw", (data) => {
  drawLine(
    data.x1,
    data.y1,
    data.x2,
    data.y2,
    data.color,
    data.size,
    false
  );
});
