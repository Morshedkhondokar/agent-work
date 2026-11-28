import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { ChatGoogle } from "@langchain/google";
const app = express();
const port = process.env.PORT || 5000;
app.use(express.json());

// ================ streaming output ==============
// const main = async ()=>{
//     const responseStream = await ai.models.generateContentStream({
//         model:'gemini-3.5-flash-lite',
//         contents:"what is python"
//     })

//     for await (const chunk of responseStream){
//         console.log(chunk.text)
//     }

// }

// ============ by default output ===============
// const main = async ()=>{
//     const response = await ai.models.generateContent({
//         model:'gemini-3.5-flash-lite',
//         contents:"what is python"
//     })
//     console.log(response.text)
// }

// main()

// =========== api ==============
// const ai = new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
// app.post("/chat", async (req,res)=>{
//    const {prompt} = req.body;
//    const result = await ai.models.generateContent({
//         model:'gemini-3.5-flash-lite',
//         contents:prompt
//     })

//     return  res.json(result.text)
// })

// ========= langchain =============
app.post("/chat", async (req, res) => {
  const { prompt } = req.body;
  const ai = new ChatGoogle({
    model:"gemini-3.5-flash-lite",
  });

  const result = await ai.invoke([
    {
      role:"system",
      content:"you are miki my ai assistant"
    },
    {
      role:"human",
      content: prompt
    }
  ]);

  return res.json(result.content);
});

app.listen(port, () => {
  console.log("server started at: ", port);
});
