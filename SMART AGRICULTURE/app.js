// ================= Global Variables =================
let demoMode = true;
let darkMode = false;
let sensorData = { temp: [], hum: [], moist: [], labels: [] };
const maxDataPoints = 12;

// ================= DOM Elements =================
const modeModal = document.getElementById("modeModal");
const demoModeBtn = document.getElementById("demoModeBtn");
const realModeBtn = document.getElementById("realModeBtn");
const mainContent = document.getElementById("mainContent");
const modeToggleBtn = document.getElementById("modeToggleBtn");

const tempValue = document.getElementById("tempValue");
const humValue = document.getElementById("humValue");
const moistureValue = document.getElementById("moistureValue");

const tempTrend = document.getElementById("tempTrend");
const humTrend = document.getElementById("humTrend");
const moistureTrend = document.getElementById("moistureTrend");

const startBtn = document.getElementById("startIrrigationBtn");
const stopBtn = document.getElementById("stopIrrigationBtn");
const irrigationStatus = document.getElementById("irrigationStatus");
const lastIrrigation = document.getElementById("lastIrrigation");

const notificationPanel = document.getElementById("notificationPanel");
const notificationList = document.getElementById("notificationList");
const closeNotification = document.getElementById("closeNotification");

const weatherInfo = document.getElementById("weatherInfo");

// ================= Mode Selection =================
demoModeBtn.addEventListener("click", () => selectMode(true));
realModeBtn.addEventListener("click", () => selectMode(false));

function selectMode(isDemo) {
  demoMode = isDemo;
  modeModal.classList.add("hidden");
  mainContent.classList.remove("blurred");
  showToast(demoMode ? "Demo Mode Enabled" : "Real Mode Enabled");
}

// ================= Dark / Light Mode =================
modeToggleBtn.addEventListener("click", () => {
  darkMode = !darkMode;
  document.body.style.background = darkMode ? "#1a202c" : "#f0f4f8";
  document.body.style.color = darkMode ? "#e2e8f0" : "#2c7a7b";
  showToast(darkMode ? "🌙 Dark Mode Enabled" : "☀️ Light Mode Enabled");
});

// ================= Notification Helper =================
function showNotification(message, type = "info") {
  const li = document.createElement("li");
  li.textContent = message;
  if (type === "alert") li.classList.add("blink");
  notificationList.prepend(li);
  notificationPanel.classList.remove("hidden");

  // Voice Alert
  const utter = new SpeechSynthesisUtterance(message);
  speechSynthesis.speak(utter);

  setTimeout(() => {
    li.remove();
    if (notificationList.children.length === 0) notificationPanel.classList.add("hidden");
  }, 6000);
}
closeNotification.addEventListener("click", () => notificationPanel.classList.add("hidden"));

// ================= Toastify =================
function showToast(msg) {
  Toastify({ text: msg, duration: 3000, gravity:"top", position:"right", backgroundColor:"linear-gradient(90deg,#2c7a7b,#319795)" }).showToast();
}

// ================= Gauge Helper =================
function drawGauge(canvas, value, max=100, color="#2a9d8f") {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height, canvas.width/2-5, Math.PI, Math.PI*2, false);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 10;
  ctx.stroke();

  const endAngle = Math.PI + (Math.PI*value/max);
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height, canvas.width/2-5, Math.PI, endAngle, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.font = "12px Arial";
  ctx.fillStyle = "#2c7a7b";
  ctx.textAlign = "center";
  ctx.fillText(value + "%", canvas.width/2, canvas.height-10);
}

// ================= Sensor Chart =================
const sensorCtx = document.getElementById("sensorChart").getContext("2d");
const sensorChart = new Chart(sensorCtx, {
  type:"line",
  data: { labels:[], datasets:[
    { label:"Temp (°C)", data:[], borderColor:"#e63946", backgroundColor:"rgba(230,57,70,0.15)", fill:true, tension:0.3 },
    { label:"Humidity (%)", data:[], borderColor:"#457b9d", backgroundColor:"rgba(69,123,157,0.15)", fill:true, tension:0.3 },
    { label:"Moisture (%)", data:[], borderColor:"#2a9d8f", backgroundColor:"rgba(42,157,143,0.15)", fill:true, tension:0.3 }
  ]},
  options:{ responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true } } }
});

// ================= Weather Fetch =================
const apiKey = "YOUR_OPENWEATHER_API_KEY";
const cities = ["Gangtok","Pelling","Namchi"];
async function fetchWeather() {
  weatherInfo.innerHTML = "";
  for (const city of cities){
    try {
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${apiKey}`);
      const data = await res.json();
      const temp = data.main.temp;
      const hum = data.main.humidity;
      const desc = data.weather[0].description;
      const div = document.createElement("div");
      div.innerHTML = `<i class="fas fa-cloud-sun"></i> ${city}: ${temp}°C, ${hum}%, ${desc}`;
      weatherInfo.appendChild(div);
    } catch(e){
      console.error(e);
    }
  }
}

// ================= Demo / Real Sensor Data =================
function getRandom(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

function updateSensors(){
  const now = new Date().toLocaleTimeString();
  const temp = demoMode ? getRandom(20,35) : getRandom(25,32);
  const hum = demoMode ? getRandom(40,90) : getRandom(50,80);
  const moist = demoMode ? getRandom(20,80) : getRandom(25,60);

  // Update gauges
  drawGauge(document.getElementById("tempGauge"), temp, 50, "#e63946");
  drawGauge(document.getElementById("humGauge"), hum, 100, "#457b9d");
  drawGauge(document.getElementById("moistGauge"), moist, 100, "#2a9d8f");

  // Update cards
  tempValue.textContent = temp + " °C"; humValue.textContent = hum + " %"; moistureValue.textContent = moist + " %";

  // Trends
  tempTrend.textContent = temp>32?"High trend":"Normal trend";
  humTrend.textContent = hum<45?"Low trend":"Normal trend";
  moistureTrend.textContent = moist<30?"Low trend":"Normal trend";

  // Alerts
  if(temp>32) showNotification("🔥 High Temperature Detected!", "alert");
  if(moist<30) showNotification("💧 Soil Moisture Low!", "alert");

  // Update Chart
  sensorData.labels.push(now);
  sensorData.temp.push(temp); sensorData.hum.push(hum); sensorData.moist.push(moist);
  if(sensorData.labels.length>maxDataPoints){
    sensorData.labels.shift(); sensorData.temp.shift(); sensorData.hum.shift(); sensorData.moist.shift();
  }
  sensorChart.data.labels = sensorData.labels;
  sensorChart.data.datasets[0].data = sensorData.temp;
  sensorChart.data.datasets[1].data = sensorData.hum;
  sensorChart.data.datasets[2].data = sensorData.moist;
  sensorChart.update();
}

// ================= Irrigation Control =================
startBtn.addEventListener("click", () => {
  const duration = parseInt(document.getElementById("irrigationDuration").value);
  if(isNaN(duration)||duration<=0){ showToast("⚠️ Enter valid duration"); return; }
  startBtn.disabled=true; stopBtn.disabled=false; irrigationStatus.textContent="Irrigation in progress 💧";
  showNotification(`💧 Irrigation Started for ${duration} mins`);
  setTimeout(() => {
    irrigationStatus.textContent="Idle ✅";
    lastIrrigation.textContent = new Date().toLocaleTimeString();
    showNotification(`💧 Irrigation Completed (${duration} mins)`);
    startBtn.disabled=false; stopBtn.disabled=true;
  }, duration*1000); // Demo seconds instead of minutes
});

stopBtn.addEventListener("click", () => {
  irrigationStatus.textContent="Stopped ❌";
  showNotification("Irrigation Manually Stopped", "alert");
  startBtn.disabled=false; stopBtn.disabled=true;
});

// ================= Interval Updates =================
setInterval(()=>{
  updateSensors();
  if(!demoMode) fetchWeather();
}, 3000);

// ================= Initial Setup =================
modeModal.classList.remove("hidden");
mainContent.classList.add("blurred");
