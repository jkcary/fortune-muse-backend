import type { Lang } from "../../lib/i18n.js";
import { z } from "zod";

export const ACTION_GUIDE_VERSION = "crystal-2";
export const ActionText = z
  .string()
  .trim()
  .min(40)
  .max(1200)
  .refine(
    (value) =>
      /^1[.)]\s[\s\S]*\n\s*2[.)]\s[\s\S]*\n\s*3[.)]\s[\s\S]*\n\s*4[.)]\s/.test(
        value,
      ),
    "Use four ordered, numbered paragraphs for the action guide.",
  );

/** Product adaptation of philosophical clarification, not quotations or claims of authorship. */
export const ACTION_STYLE = `Write a short plan the user can carry out straight from their phone, in everyday conversational language. Distinguish what the user actually reported from an interpretation or an unknown. Use their actual goal, constraints, location and time frame when supplied. A suggested plan or time is a proposal, never a fact about their schedule.
Choose ONE practical approach. Specify whom or what to choose using observable criteria (for example, a friend they have spoken with recently who enjoys group activities), which tool or place to use, when to start, and what to do there. If the user did not name an app, suggest their usual messaging or notes app; do not assume they use a particular service.
Give two or three short, consecutive instructions for that approach, within a suggested 10-20 minute session or another reasonable budget. Every instruction in this session must be doable without waiting for someone else to respond. For an outing, find one suitable event first, then invite someone to that specific option. Include a usable artifact: one exact sentence to send, a filled-in example, or exact search terms plus a filter. "Ask a friend", "look for events", "write down your thoughts", "communicate more" or "try something new" alone are insufficient. If suggesting an event search, state the actual words to type, a date/distance/budget filter as a proposal, and a clear rule for picking one result. If no city was shared, use “near me” or “附近” in the search instead of a placeholder such as “city name + interest + this week”. If no hobby was shared, offer one low-pressure category explicitly as a suggestion, such as a beginner-friendly board-game session, not an unspecified “interest activity”.
Make the copied sentence do useful work: include a concrete proposed time window or question, what the recipient can respond to, and any relevant constraint the user supplied. Do not use placeholders, brackets or blanks anywhere in a suggested message. When an event has yet to be chosen, the step before sending should tell the user to attach the real event link, and the copied message can refer to that attachment, for example “I found a beginner-friendly session this week and attached the link. Does its time work for you to come along?” Never fill in a made-up event or venue. The Pick paragraph only chooses a target using criteria; it must not require asking another person for a recommendation before the Do paragraph can start. When a detail is missing, offer one realistic default explicitly as a suggestion. With no safe contact available, provide a public-search or private-draft fallback.
Finish with a visible deliverable and a time-bounded next move. For example, save one event link with its time and cost, or send one invitation proposing a time window. Merely sending a vague message or writing "I tried" is insufficient. Success of the action is distinct from finding a partner, earning money, or another person's agreement. If there is no reply, suggest an appropriate wait (such as 48 hours), then an alternate path that does not involve repeatedly contacting the same person.
Use only supplied verified venue/menu/weather data for named local recommendations; otherwise provide a concrete local search using the user's city. Do not invent a current event, opening hours, price, user's friends or another person's feelings. Tie the approach lightly to the actual hexagram if useful, then focus on the steps. Never guarantee outcomes, prescribe investments or contract/payment terms, or recommend unsafe contact. Avoid repeating reassurance, abstract definitions, or a closing lecture.`;

export function actionFieldRules(language: Lang): string {
  const headings =
    language === "zh-Hans"
      ? "Use exact Simplified Chinese headings: 1. 先选好; 2. 照着做; 3. 直接这样说; 4. 做到这里就算完成."
      : language === "zh-Hant"
        ? "Use exact Traditional Chinese headings: 1. 先選好; 2. 照著做; 3. 直接這樣說; 4. 做到這裡就算完成."
        : "Use exact English headings: 1. Pick; 2. Do; 3. Use these words; 4. Finish. Do not use any non-English characters in the headings.";
  return `The action field must contain four short numbered paragraphs, each with a short heading in the requested language: 1. Pick (one concrete target and the criteria to choose it); 2. Do (when to start, a time budget, and 2-3 consecutive instructions using a specific tool or search); 3. Use these words (one exact, ready-to-copy message or filled-in note); 4. Finish (a visible deliverable, a time to check, and a specific alternate path if the first step stalls). ${headings} Keep the whole action within 1200 characters. Do not pad it with an introduction or conclusion. The reflection field, when requested, is one brief check-in question about that deliverable; do not repeat the plan or add an essay.`;
}
export const ACTION_FIELD_RULES = actionFieldRules("en-US");

export function sampleAction(topic: "wealth" | "love", language: Lang) {
  const love = topic === "love";
  if (language === "zh-Hans")
    return love
      ? `1. 先选好
选一个你想认真聊的主题，例如这周能否一起吃顿饭。只有在彼此愿意联系的情况下，再考虑发邀请。

2. 照着做
今天方便时花 10 分钟，打开你常用的聊天软件，选一个双方都方便考虑的时间段，例如周六下午；先把邀请写成草稿，再决定是否发出。

3. 直接这样说
可以这样写：“这周六下午想一起喝杯东西吗？如果这个时间不方便，也可以说说你哪天有空。”

4. 做到这里就算完成
留下一条带时间的邀请。若发出后 48 小时没回复，先不追加追问，给自己的周末安排一项独立活动；对方是否赴约，等实际答复。`
      : `1. 先选好
选当前最影响决定的一个问题，例如项目什么时候开始。找出负责这件事的人，或一份能核实的信息。

2. 照着做
今天方便时花 10 分钟，在备忘录写下问题；打开项目群、邮件或公告，先看有没有答案。有的话记下来源；没有再发一条确认消息。

3. 直接这样说
可以发：“我在安排本周的时间，想确认这个项目预计哪天开始。这个日期已经确定了吗？”根据你实际要问的事替换“开始日期”。

4. 做到这里就算完成
留下一个明确问题和查到的来源，或一条已发出的确认消息。48 小时还没答复，就在计划里标为待确认，先做不依赖这个答案的部分。`;
  if (language === "zh-Hant")
    return love
      ? `1. 先選好
選一個你想好好聊的主題，例如這週能否一起吃頓飯。只有在彼此願意聯絡的情況下，再考慮發邀請。

2. 照著做
今天方便時花 10 分鐘，打開常用的通訊軟體，選一個雙方都方便考慮的時段，例如週六下午；先把邀請寫成草稿，再決定是否送出。

3. 直接這樣說
可以寫：“這週六下午想一起喝杯東西嗎？如果這個時間不方便，也可以說說你哪天有空。”

4. 做到這裡就算完成
留下一則帶時間的邀請。若送出後 48 小時沒回覆，先不追加詢問，給自己的週末安排一項獨立活動；對方是否赴約，等實際答覆。`
      : `1. 先選好
選目前最影響決定的一個問題，例如專案何時開始。找出負責的人，或一份能核實的資訊。

2. 照著做
今天方便時花 10 分鐘，在備忘錄寫下問題；打開專案群組、郵件或公告，先找現成答案。有就記下來源，沒有再發一則確認訊息。

3. 直接這樣說
可以寫：“我在安排本週的時間，想確認這個專案預計哪天開始。這個日期已經確定了嗎？”依實際問題替換“開始日期”。

4. 做到這裡就算完成
留下一個明確問題和查到的來源，或一則已送出的確認訊息。48 小時仍沒答覆，就在計畫裡標為待確認，先做不依賴這個答案的部分。`;
  return love
    ? `1. Pick
Choose one thing you want to discuss, such as meeting this weekend. Consider an invitation only if contact is welcome.

2. Do
Take 10 minutes today if convenient. Open your usual messaging app, choose a proposed time such as Saturday afternoon, and draft the invitation before deciding whether to send it.

3. Use these words
Try: “Would you like to get a coffee on Saturday afternoon? If that does not suit you, is there another time you would prefer?”

4. Finish
Keep one invitation with a proposed time. If sent and unanswered after 48 hours, leave it there and arrange one independent weekend activity; wait for an actual reply before treating the meeting as agreed.`
    : `1. Pick
Choose one question that affects your next decision, such as the project start date. Find the person or document that could answer it.

2. Do
Take 10 minutes today if convenient. Write the question in your notes app. Check the project thread, email or announcement; save the source if answered, otherwise draft a confirmation message.

3. Use these words
Try: “I am planning my week. What date is this project expected to start, and is that date confirmed?” Adapt the start-date example to your actual question.

4. Finish
Keep the question and its source, or one sent confirmation message. If unanswered after 48 hours, mark the date unconfirmed and work on something that does not depend on that answer.`;
}
