const $ = (id) => document.getElementById(id);
let currentStep = 1;
let registration = null;

function showStep(step) {
  currentStep = step;
  document.querySelectorAll(".form-step").forEach((el, i) => el.classList.toggle("visible", i + 1 === step));
  document.querySelectorAll(".step").forEach((el, i) => {
    el.classList.toggle("active", i + 1 === step);
    el.classList.toggle("done", i + 1 < step);
  });
  document.querySelectorAll(".error").forEach(el => el.textContent = "");
  window.scrollTo({top: 0, behavior: "smooth"});
}

function cleanText(value) { return value.trim(); }
function gradeDiscount(grade) {
  return ({1: 0, 2: 0.05, 3: 0.10, 4: 0.15})[grade] ?? 0;
}
function scoreDiscount(score) {
  if (score >= 90) return 0.10;
  if (score >= 80) return 0.05;
  return 0;
}
function money(value) { return `${Math.floor(value)} 元`; }
function selected(name) { return document.querySelector(`input[name="${name}"]:checked`)?.value || ""; }

$("toStep2").addEventListener("click", () => {
  const name = cleanText($("studentName").value);
  const grade = Number($("grade").value);
  const scoreText = $("score").value;
  const score = Number(scoreText);
  if (!name) return $("error1").textContent = "請輸入姓名。";
  if (!$("grade").value || grade < 1 || grade > 4) return $("error1").textContent = "請選擇有效的年級。";
  if (scoreText === "" || !Number.isFinite(score) || score < 0 || score > 100) return $("error1").textContent = "平均成績請輸入 0 到 100 之間的數字。";
  registration = {name, grade, score};
  showStep(2);
});

document.querySelectorAll('input[name="activity"]').forEach(input => input.addEventListener("change", () => {
  ["soccerFields", "tennisFields", "golfFields"].forEach(id => $(id).classList.add("hidden"));
  const target = {soccer:"soccerFields", tennis:"tennisFields", golf:"golfFields"}[selected("activity")];
  if (target) $(target).classList.remove("hidden");
  $("error2").textContent = "";
}));

$("memberCount").addEventListener("change", () => {
  const count = Number($("memberCount").value);
  const container = $("memberInputs");
  container.innerHTML = "";
  for (let i = 1; i <= count; i++) {
    const wrap = document.createElement("div");
    const label = document.createElement("label");
    label.htmlFor = `member${i}`;
    label.textContent = `第 ${i} 位隊員姓名`;
    const input = document.createElement("input");
    input.type = "text"; input.id = `member${i}`; input.placeholder = "請輸入姓名";
    wrap.append(label, input); container.append(wrap);
  }
});
document.querySelectorAll('input[name="tennisType"]').forEach(input => input.addEventListener("change", () => {
  $("partnerWrap").classList.toggle("hidden", selected("tennisType") !== "2");
}));
$("backTo1").addEventListener("click", () => showStep(1));
$("backTo2").addEventListener("click", () => showStep(2));

$("toStep3").addEventListener("click", () => {
  const activity = selected("activity");
  if (!activity) return $("error2").textContent = "請先選擇一項活動。";
  let detail = {}, activityName = "", baseFee = 0, description = [];
  if (activity === "soccer") {
    const team = cleanText($("teamName").value);
    const count = Number($("memberCount").value);
    const members = Array.from({length: count}, (_, i) => cleanText($(`member${i+1}`)?.value || ""));
    if (!team) return $("error2").textContent = "請輸入隊伍名稱。";
    if (!count || count < 1 || count > 50) return $("error2").textContent = "請選擇 1 到 50 位隊員。";
    if (members.some(x => !x)) return $("error2").textContent = "請完整填寫每位隊員姓名。";
    if (count < 5) return $("error2").textContent = "足球活動至少需要 5 位隊員，請增加隊員人數。";
    activityName = "足球"; baseFee = count * 100;
    detail = {team, members}; description = [["隊伍名稱", team], ["隊員名單", members.join("、")], ["隊員人數", `${count} 位`]];
  } else if (activity === "tennis") {
    const type = selected("tennisType");
    if (!type) return $("error2").textContent = "請選擇網球單打或雙打。";
    const partner = cleanText($("partner").value);
    if (type === "2" && !partner) return $("error2").textContent = "雙打請輸入搭檔姓名。";
    activityName = "網球"; baseFee = type === "1" ? 150 : 250;
    detail = {type: type === "1" ? "單打" : "雙打", partner: type === "2" ? partner : ""};
    description = [["報名方式", detail.type], ...(type === "2" ? [["搭檔姓名", partner]] : [])];
  } else {
    const session = selected("golfSession");
    if (!session) return $("error2").textContent = "請選擇高爾夫練習場次。";
    activityName = "高爾夫";
    const names = {1:"早上場", 2:"下午場", 3:"晚上場"};
    baseFee = ({1:200, 2:250, 3:300})[session];
    detail = {session: names[session]};
    description = [["練習場次", names[session]]];
  }
  const gd = gradeDiscount(registration.grade), sd = scoreDiscount(registration.score);
  const finalFee = Math.floor(baseFee * (1 - gd - sd));
  registration = {...registration, activity, activityName, baseFee, gd, sd, finalFee, detail, description};
  renderSummary();
  showStep(3);
});

function row(label, value) {
  return `<div class="summary-row"><span>${label}</span><strong>${escapeHtml(String(value))}</strong></div>`;
}
function escapeHtml(str) {
  return str.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function renderSummary() {
  const r = registration;
  $("summary").innerHTML = `
    <div class="summary-card">
      <div class="summary-title">學生基本資料</div>
      ${row("學生姓名", r.name)}${row("目前年級", ` ${r.grade} 年級`)}${row("平均成績", `${r.score} 分`)}
    </div>
    <div class="summary-card">
      <div class="summary-title">活動報名內容｜${r.activityName}</div>
      ${r.description.map(([k,v]) => row(k,v)).join("")}
    </div>
    <div class="fee-card">
      <div class="fee-row"><span>原始費用</span><strong>${money(r.baseFee)}</strong></div>
      <div class="fee-row"><span>年級折扣（${Math.round(r.gd*100)}%）</span><strong>-${money(r.baseFee*r.gd)}</strong></div>
      <div class="fee-row"><span>成績折扣（${Math.round(r.sd*100)}%）</span><strong>-${money(r.baseFee*r.sd)}</strong></div>
      <div class="fee-total"><span>折扣後費用</span><strong>${money(r.finalFee)}</strong></div>
    </div>`;
}
$("submitRegistration").addEventListener("click", () => {
  $("registrationForm").classList.add("hidden");
  $("success").classList.remove("hidden");
  $("successText").textContent = `${registration.name}，你已完成${registration.activityName}活動報名。`;
  $("successDetails").innerHTML = `<div class="summary-card"><div class="summary-title">報名結果</div>${row("活動", registration.activityName)}${row("折扣後費用", money(registration.finalFee))}</div>`;
  document.querySelectorAll(".step").forEach(el => {el.classList.remove("active"); el.classList.add("done");});
  window.scrollTo({top:0,behavior:"smooth"});
});
$("restart").addEventListener("click", () => window.location.reload());
