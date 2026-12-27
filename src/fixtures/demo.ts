import sample from "../../samples/demo-audit-session.json";
import { parseSession } from "../core/model";
export const demo = () => parseSession(JSON.stringify(sample));
