let video;

// 新增 ml5.js 臉部辨識與狀態變數
let faceMesh;
let faces = [];
let btn;
let isModelLoaded = false;

function setup() {
  // 1. 產生一個全螢幕的畫布
  createCanvas(windowWidth, windowHeight);
  
  // 取得攝影機影像
  video = createCapture(VIDEO);
  video.hide(); // 隱藏原本預設產生在畫布外的 HTML 影片標籤
  
  // 初始化臉部辨識模型 (facemesh)
  if (ml5.faceMesh) {
    // 支援最新版 ml5 (v1.0+)
    faceMesh = ml5.faceMesh({ maxFaces: 1 }, () => {
      console.log("模型載入成功 (v1.x)");
      isModelLoaded = true;
      faceMesh.detectStart(video, (results) => {
        faces = results;
      });
    });
  } else if (ml5.facemesh) {
    // 支援舊版 ml5 (v0.12.x)
    faceMesh = ml5.facemesh(video, () => {
      console.log("模型載入成功 (v0.12.x)");
      isModelLoaded = true;
    });
    faceMesh.on("predict", (results) => {
      faces = results;
    });
  } else {
    console.log("找不到 ml5.faceMesh 或 ml5.facemesh，請確認 ml5.js 已成功載入");
  }
  
  // 產生截圖按鈕
  btn = createButton('儲存剪圖');
  // 將按鈕放置在視窗下方中央
  btn.position(width / 2 - 40, height * 0.85); 
  btn.mousePressed(saveVideoImage);
}

function draw() {
  // 畫布的背景顏色為 e7c6ff
  background('#e7c6ff');
  
  // 顯示的影像寬高改為整個畫布寬高的 50%
  let vidW = width * 0.5;
  let vidH = height * 0.5;
  
  // 將視訊影像置中，計算左上角起始座標
  let startX = (width - vidW) / 2;
  let startY = (height - vidH) / 2;
  
  // 在置中上方加上指定文字
  fill(0);
  noStroke();
  textAlign(CENTER, TOP);
  textSize(28);
  text("411730046", width / 2, 20);

  // 繪製視訊影像並解決左右顛倒的問題
  if (video.loadedmetadata) {
    push();
    translate(startX + vidW, startY);
    scale(-1, 1);
    image(video, 0, 0, vidW, vidH);
    pop();
  }
  
  // 顯示模型載入中的提示文字
  if (!isModelLoaded) {
    fill(255, 50, 50);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(20);
    text("AI 模型載入中，請稍候...", width / 2, startY + vidH + 30);
  }
  
  // 若辨識到臉部，開始進行遮罩與線條繪製
  if (faces && faces.length > 0 && video.width > 0) {
    let face = faces[0];
    let keypoints = face.keypoints || face.scaledMesh; // 相容不同版本 ml5 API
      
    if (keypoints) {
      let mappedPoints = [];
      // 對應特徵點座標與反轉畫面
      for (let j = 0; j < 468; j++) {
        let kp = keypoints[j];
        if (!kp) continue;
        let px = kp.x !== undefined ? kp.x : kp[0];
        let py = kp.y !== undefined ? kp.y : kp[1];
        
        let mappedX = startX + vidW - map(px, 0, video.width, 0, vidW);
        let mappedY = startY + map(py, 0, video.height, 0, vidH);
        mappedPoints[j] = { x: mappedX, y: mappedY };
      }
      
      // 定義臉部最外層輪廓
      let silhouette = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
      
      // 利用 beginContour 在顏色為 fdf0d5 的矩形中挖出臉部的洞
      fill('#fdf0d5');
      noStroke();
      beginShape();
      // 外部大矩形覆蓋整個視訊畫面 (順時針)
      vertex(startX, startY);
      vertex(startX + vidW, startY);
      vertex(startX + vidW, startY + vidH);
      vertex(startX, startY + vidH);
      
      // 內部臉部輪廓 (逆時針方向挖掘)
      beginContour();
      for (let j = 0; j < silhouette.length; j++) {
        let pt = mappedPoints[silhouette[j]];
        if (pt) vertex(pt.x, pt.y);
      }
      endContour();
      endShape(CLOSE);
      
      // 定義利用 line 指令畫線的輔助函數
      let drawLines = (indices, c, weight, closeLoop = true) => {
        push();
        stroke(c);
        strokeWeight(weight);
        // 加上發光效果增強視覺
        drawingContext.shadowBlur = 10;
        drawingContext.shadowColor = c;
        
        for (let j = 0; j < indices.length - 1; j++) {
          let p1 = mappedPoints[indices[j]];
          let p2 = mappedPoints[indices[j+1]];
          if (p1 && p2) line(p1.x, p1.y, p2.x, p2.y);
        }
        // 根據參數決定是否將結尾與開頭串連
        if (closeLoop) {
          let pStart = mappedPoints[indices[0]];
          let pEnd = mappedPoints[indices[indices.length - 1]];
          if (pStart && pEnd) line(pEnd.x, pEnd.y, pStart.x, pStart.y);
        }
        pop();
      };
      
      // 1. 畫出臉部的藍色螢光輪廓，粗細 2
      drawLines(silhouette, color(0, 255, 255), 2);
      
      // 2. 嘴唇
      let lips1 = [409, 270, 269, 267, 0, 37, 39, 40, 185, 61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
      let lips2 = [76, 77, 90, 180, 85, 16, 315, 404, 320, 307, 306, 408, 304, 303, 302, 11, 72, 73, 74, 184];
      drawLines(lips1, color(255, 0, 0), 1);
      drawLines(lips2, color(255, 0, 0), 1);
      
      // 3. 雙眼外圈 (黑眼圈效果, 粗細 15, 灰黑色)
      let rightEyeOuter = [130, 247, 30, 29, 27, 28, 56, 190, 243, 112, 26, 22, 23, 24, 110, 25];
      let leftEyeOuter = [463, 467, 260, 259, 257, 258, 286, 414, 341, 256, 252, 253, 254, 339, 255, 359];
      drawLines(rightEyeOuter, color(50, 50, 50), 15);
      drawLines(leftEyeOuter, color(50, 50, 50), 15);
      
      // 4. 雙眼內圈 (保留白線或細線框出眼睛)
      let rightEyeInner = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
      let leftEyeInner = [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249];
      drawLines(rightEyeInner, color(255), 1);
      drawLines(leftEyeInner, color(255), 1);
      
      // 5. 眉毛 (不封閉線段)
      let rightEyebrow = [46, 53, 52, 65, 55, 107, 66, 105, 63, 70];
      let leftEyebrow = [276, 283, 282, 295, 285, 336, 296, 334, 293, 300];
      drawLines(rightEyebrow, color(255, 255, 0), 2, false);
      drawLines(leftEyebrow, color(255, 255, 0), 2, false);
      
      // 6. 鼻子中線 (不封閉線段)
      let nose = [168, 6, 197, 195, 5, 4, 1, 19, 94];
      drawLines(nose, color(0, 255, 0), 2, false);
      
      // 7. 畫出所有 468 個特徵點，增強科技感網點效果
      fill(255, 150);
      noStroke();
      for (let j = 0; j < mappedPoints.length; j++) {
        let pt = mappedPoints[j];
        if (pt) circle(pt.x, pt.y, 1.5);
      }
    }
  }
}

// 當按下按鈕時觸發的儲存圖片函數
function saveVideoImage() {
  let vidW = width * 0.5;
  let vidH = height * 0.5;
  let startX = (width - vidW) / 2;
  let startY = (height - vidH) / 2;
  
  // 利用 get() 剪下位於中央視訊區域的影像
  let img = get(startX, startY, vidW, vidH);
  img.save('capture', 'jpg');
}
