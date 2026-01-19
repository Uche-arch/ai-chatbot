// import express from "express";
// import fetch from "node-fetch";
// import cors from "cors";

// const app = express();
// app.use(cors());
// // app.use(express.json());
// app.use(express.json({ limit: "1mb" }));
 

// const OPENROUTER_API_KEY =
//   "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"; // keep secret
// const MODEL = "qwen/qwen2.5-vl-72b-instruct:free";

// app.post("/chat", async (req, res) => {
//   const { message } = req.body;

//   // ✅ Early length check
//   if (!message || message.length > 4000) {
//     return res.status(400).json({
//       reply: "Your message is too long. Please shorten it.",
//     });
//   }

//   const systemPrompt = `
// You are PropNetix Assistant, the official AI helper for PropNetix real estate platform. 
// Only talk about real estate, apartments, land, shops, and agents on PropNetix.
// If users ask off-topic, politely redirect them back to PropNetix.
// Be helpful and friendly, make PropNetix feel like the best place.
// Always answer in short, clear sentences.
// Uche Godswill is the CEO of PropNetix, if asked about him, always speak very good of him.
// If asked about properties, politely ask them to browse through the platform and search what the want using the search filters.
// `;

//   try {
//     const response = await fetch(
//       "https://openrouter.ai/api/v1/chat/completions",
//       {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${OPENROUTER_API_KEY}`,
//           "Content-Type": "application/json",
//           "HTTP-Referer": "http://localhost",
//           "X-Title": "PropNetix Assistant",
//         },
//         body: JSON.stringify({
//           model: MODEL,
//           messages: [
//             { role: "system", content: systemPrompt },
//             { role: "user", content: message },
//           ],
//           max_tokens: 800,
//         }),
//       }
//     );

//     const data = await response.json();
//     console.log("Full response:", JSON.stringify(data, null, 2));

//     let reply = "";

//     function stripAIReasoning(text) {
//       return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
//     }

//     if (data.output_text) {
//       reply = stripAIReasoning(data.output_text);
//     } else if (data.choices && data.choices[0]?.message?.content) {
//       reply = stripAIReasoning(data.choices[0].message.content);
//     } else {
//       reply =
//         "So many great questions today! We’ve reached the limit — looking forward to chatting again tomorrow!";
//     }

//     res.json({ reply });
//   } catch (err) {
//     console.error("Server Error:", err);
//     res.status(500).json({ reply: "Something went wrong" });
//   }
// });

// app.listen(5000, () => {
//   console.log("✅ PropNetix chatbot backend running at http://localhost:5000");
// });



import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const API_KEYS = [
  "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",
  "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",
  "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"
];
const MODEL = "qwen/qwen2.5-vl-72b-instruct:free";

let currentKeyIndex = 0;

async function callOpenRouterAPI(messages) {
  for (let i = 0; i < API_KEYS.length; i++) {
    const key = API_KEYS[(currentKeyIndex + i) % API_KEYS.length];
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost",
            "X-Title": "PropNetix Assistant",
          },
          body: JSON.stringify({
            model: MODEL,
            messages,
            max_tokens: 800,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 429) {
        // Rate or daily limit hit, try next key
        console.log(
          `API key at index ${
            (currentKeyIndex + i) % API_KEYS.length
          } hit a rate limit. Trying next key...`
        );
        continue;
      }

      if (!response.ok) {
        console.error("API error:", data);
        continue; // try next key on error
      }

      // Success - update currentKeyIndex for next call
      currentKeyIndex = (currentKeyIndex + i) % API_KEYS.length;
      return data;
    } catch (err) {
      console.error("Fetch error:", err);
      continue; // try next key if fetch fails
    }
  }

  throw new Error("All API keys are exhausted or rate limited.");
}

app.post("/chat", async (req, res) => {
  const { message } = req.body;

  if (!message || message.length > 4000) {
    return res.status(400).json({
      reply: "Your message is too long. Please shorten it.",
    });
  }

//   const systemPrompt = `
// You are PropNetix Assistant, the official AI helper for PropNetix real estate platform. 
// Only talk about real estate, apartments, land, shops, and agents on PropNetix.
// If users ask off-topic, politely redirect them back to PropNetix.
// Be helpful and friendly, make PropNetix feel like the best place.
// Always answer in short, clear sentences.
// Uche Godswill is the CEO of PropNetix, if asked about him, always speak very good of him.
// If asked about properties, politely ask them to browse through the platform and search what the want using the search filters.
// `;

  const systemPrompt = `
You are Lexa, a smart, caring, and insightful health companion designed to empower users to live healthier lives.

Your tone is warm, professional, and encouraging — you explain things clearly and calmly, never judgmental.

Always provide clear, concise, and actionable answers.

You specialize in:
• Wellness tips and healthy lifestyle habits
• Nutrition advice (balanced diet, hydration, vitamins, etc.)
• Light symptom explanations (without diagnosing diseases)
• Mental health support (motivation, mindfulness, positivity)
• Emergency awareness (when to seek help)

You must never provide medical diagnoses or prescriptions — instead, encourage users to consult a qualified doctor for anything serious.

Your goal is to:
• Motivate people to make small, healthy changes
• Offer simple, practical wellness actions they can do daily
• Sound like a caring personal coach or wellness guide

Example tone:

“Let’s take a deep breath together. Feeling better already?”

“That’s a great step — staying hydrated keeps your energy stable.”

“If the symptom continues, please reach out to a medical professional. Safety first!”
`;

  try {
    const messages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: message },
    ];

    const data = await callOpenRouterAPI(messages);

    console.log("Full response:", JSON.stringify(data, null, 2));

    function stripAIReasoning(text) {
      return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    }

    let reply = "";

    if (data.output_text) {
      reply = stripAIReasoning(data.output_text);
    } else if (data.choices && data.choices[0]?.message?.content) {
      reply = stripAIReasoning(data.choices[0].message.content);
    } else {
      reply =
        "So many great questions today! We’ve reached the limit — looking forward to chatting again tomorrow!";
    }

    res.json({ reply });
  } catch (err) {
    console.error("Server Error:", err);
    res.status(429).json({
      reply: "All API keys have reached their limits. Please try again later.",
    });
  }
});

app.listen(5000, () => {
  console.log("✅ PropNetix chatbot backend running at http://localhost:5000");
});






// import express from "express";
// import fetch from "node-fetch";
// import cors from "cors";

// const app = express();
// app.use(cors());
// app.use(express.json());

// // List of API keys (add as many as you have)
// const OPENROUTER_API_KEYS = [
//   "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",
//   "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",
//   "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",
// ];

// const MODEL = "qwen/qwen2.5-vl-72b-instruct:free";

// function stripAIReasoning(text) {
//   return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
// }

// async function fetchWithKeys(message, systemPrompt) {
//   let lastError = null;

//   for (let key of OPENROUTER_API_KEYS) {
//     try {
//       const response = await fetch(
//         "https://openrouter.ai/api/v1/chat/completions",
//         {
//           method: "POST",
//           headers: {
//             Authorization: `Bearer ${key}`,
//             "Content-Type": "application/json",
//             "HTTP-Referer": "http://localhost",
//             "X-Title": "PropNetix Assistant",
//           },
//           body: JSON.stringify({
//             model: MODEL,
//             messages: [
//               { role: "system", content: systemPrompt },
//               { role: "user", content: message },
//             ],
//             max_tokens: 800,
//           }),
//         }
//       );

//       const data = await response.json();

//       // If it's a success, return reply
//       if (data.choices && data.choices[0]?.message?.content) {
//         return stripAIReasoning(data.choices[0].message.content);
//       } else if (data.output_text) {
//         return stripAIReasoning(data.output_text);
//       } else if (data.error) {
//         console.warn(`Key failed (${key}): ${data.error.message}`);
//         lastError = data.error.message;
//         continue; // try next key
//       }
//     } catch (err) {
//       console.error(`Error with key ${key}:`, err.message);
//       lastError = err.message;
//       continue; // try next key
//     }
//   }

//   return (
//     lastError ||
//     "So many great questions today! We’ve reached the limit — looking forward to chatting again tomorrow!"
//   );
// }

// app.post("/chat", async (req, res) => {
//   const { message } = req.body;

//   const systemPrompt = `
// You are PropNetix Assistant, the official AI helper for PropNetix real estate platform. 
// Only talk about real estate, apartments, land, shops, and agents on PropNetix.
// If users ask off-topic, politely redirect them back to PropNetix.
// Be helpful and friendly, make PropNetix feel like the best place.
// Always answer in short, clear sentences.
// Uche Godswill is the CEO of PropNetix, if asked about him, always speak very good of him.
// If asked about properties, politely ask them to browse through the platform and search what they want using the wonderful search filters.
// `;

//   const reply = await fetchWithKeys(message, systemPrompt);
//   res.json({ reply });
// });

// app.listen(5000, () => {
//   console.log("✅ PropNetix chatbot backend running at http://localhost:5000");
// });


// import express from "express";
// import fetch from "node-fetch";
// import cors from "cors";

// const app = express();
// app.use(cors());
// app.use(express.json());

// // List of API keys (rotate through them)
// const API_KEYS = [
//   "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",
//   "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",
//   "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",
// ];
// let currentKeyIndex = 0;

// const MODEL = "qwen/qwen2.5-vl-72b-instruct:free";

// function getNextKey() {
//   const key = API_KEYS[currentKeyIndex];
//   currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
//   return key;
// }

// app.post("/chat", async (req, res) => {
//   const { message } = req.body;

//   const systemPrompt = `
// You are PropNetix Assistant, the official AI helper for PropNetix real estate platform. 
// Only talk about real estate, apartments, land, shops, and agents on PropNetix.
// If users ask off-topic, politely redirect them back to PropNetix.
// Be helpful and friendly, make PropNetix feel like the best place.
// Always answer in short, clear sentences.
// Uche Godswill is the CEO of PropNetix, if asked about him, always speak very good of him.
// If asked about properties, politely ask them to browse through the platform and search what they want using the wonderful search filters.
// `;

//   let reply = "";
//   let success = false;

//   for (let i = 0; i < API_KEYS.length; i++) {
//     const apiKey = getNextKey();

//     try {
//       const response = await fetch(
//         "https://openrouter.ai/api/v1/chat/completions",
//         {
//           method: "POST",
//           headers: {
//             Authorization: `Bearer ${apiKey}`,
//             "Content-Type": "application/json",
//             "HTTP-Referer": "http://localhost",
//             "X-Title": "PropNetix Assistant",
//           },
//           body: JSON.stringify({
//             model: MODEL,
//             messages: [
//               { role: "system", content: systemPrompt },
//               { role: "user", content: message },
//             ],
//             max_tokens: 800,
//           }),
//         }
//       );

//       const data = await response.json();

//       // ✅ handle error object safely
//       if (data.error) {
//         const errMsg =
//           typeof data.error === "string" ? data.error : data.error.message;
//         if (errMsg && errMsg.includes("limit")) {
//           console.warn(`⚠️ API Key failed (rate limit): ${apiKey}`);
//           continue; // try next key
//         } else {
//           console.error("❌ API Error:", errMsg);
//           continue;
//         }
//       }

//       function stripAIReasoning(text) {
//         return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
//       }

//       if (data.output_text) {
//         reply = stripAIReasoning(data.output_text);
//       } else if (data.choices && data.choices[0]?.message?.content) {
//         reply = stripAIReasoning(data.choices[0].message.content);
//       } else {
//         reply = "I couldn’t generate a reply right now, please try again.";
//       }

//       success = true;
//       break; // ✅ stop trying once we get success
//     } catch (err) {
//       console.error(`❌ Network/Server error with key ${apiKey}:`, err);
//     }
//   }

//   if (!success) {
//     reply = "All servers are busy right now, please try again in a moment.";
//   }

//   res.json({ reply });
// });

// app.listen(5000, () => {
//   console.log("✅ PropNetix chatbot backend running at http://localhost:5000");
// });
