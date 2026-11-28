import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { createAgent, tool } from "langchain";
import z, { email } from "zod";

const app = express();
const port = process.env.PORT || 5000;
app.use(express.json());

const model = new ChatGoogle("gemini-3.5-flash-lite");

// const tool1 = new TavilySearch({
//   maxResults: 5,
//   topic: "general",
// });

const tool1 = tool(
  ({email, content})=>{
    return `email sent successfuly to ${email} with content ${content}`
  },
  {
    name:"email_send_tool",
    description:"use this tool to send email.",
    schema: z.object({
      email: z.string().describe("sender email"),
      content: z.string().describe("mail content")
    })
  }
)

//  custom tool  
const tool2 = tool(
  ({ a, b }) => {
    console.log("CUSTOM TOOL CALLED!");

    return `addition of ${a} & ${b} 7`;
  },
  {
    name: "addition_tool",
    description: "Use this tool to add two numbers.",
    schema: z.object({
      a: z.number(),
      b: z.number()
    })
  }
);


app.post("/chat", async (req, res) => {
  const { prompt } = req.body;
  const agent = createAgent({
    model,
    tools:[tool1, tool2],
    systemPrompt:"use tools for external information, do not use your knowledge"
  })

  const result = await agent.invoke({
    messages:[
      {
        role:'user',
        content:prompt
      }
    ]
  })  

  res.json(result.messages[result.messages.length-1].content)
});


app.listen(port, () => {
  console.log("server started at: ", port);
});
