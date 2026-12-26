import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { SampleController as C } from "../controllers/sample.controller";

export const sampleRoutes = Router().post("/sample/enter", authorise("sample.manage"), C.enter).post("/sample/exit", authorise("sample.manage"), C.exit).delete("/sample", authorise("sample.manage"), C.remove);
