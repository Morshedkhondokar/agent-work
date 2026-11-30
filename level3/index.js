import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { createAgent, tool } from "langchain";
import z, { email } from "zod";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { MemorySaver, MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";

const app = express();
const port = process.env.PORT || 5000;
app.use(express.json());

const client = new MongoClient(process.env.MONGODB_URI)


const checkpointer = new MongoDBSaver({client});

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

const tools = [tool1, tool2]

const model = new ChatGoogle("gemini-3.5-flash-lite").bindTools(tools)

const toolNode = new ToolNode(tools);

const agent = async(state)=>{
    const result = await model.invoke(
      state.messages
    )

    return {
      messages:[result]
    }
}


const shouldContinue = async (state)=>{
  // console.log("state <<<<<<<<<<<<<<<<<<<<<===================",state)
  if(state.messages[state.messages.length - 1].tool_calls.length > 0){
    return "tool_node"
  }else{
    return "__end__"
  }
}


const graph = new StateGraph(MessagesAnnotation)
.addNode("agent",agent)
.addNode("tool_node", toolNode)
.addEdge("__start__", "agent")
.addConditionalEdges("agent", shouldContinue)
.addEdge('tool_node','agent')
.compile({checkpointer})


app.post("/chat", async (req, res) => {
  const { prompt } = req.body;

  const result = await graph.invoke({
    messages:[
      {
    role: "system",
    content: "use tools for external information, do not use your knowledge"
  },
      {
        role:"user",
        content:prompt,
      }
    ]
  },
  {
    configurable: {thread_id: "1"}
  }

)

  // console.log("result================>>>>>>>>>>>>>>>", result.messages)

 return  res.json(result.messages[result.messages.length - 1].content)
  
});


app.listen(port, () => {
  console.log("server started at: ", port);
});
