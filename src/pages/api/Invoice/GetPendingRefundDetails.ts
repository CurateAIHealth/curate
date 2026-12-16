import { RefundDetailsfromDB } from "@/Lib/auth";
import type { NextApiRequest, NextApiResponse } from "next";
export default async function RefundDetails(req: NextApiRequest, res: NextApiResponse) {
    try {
        const { data } = req.body;
        // Perform any necessary validation on the data received from the request body
        if (!data) {
            return res.status(400).json({ success: false, message: "Missing required data in request body" });
        }
        console.log("Received data for pending refund details:", data);
        const response = await RefundDetailsfromDB(data);
        console.log("Refund details fetched:", response);
        return res.status(200).json({ success: true, message: "Refund details fetched successfully", data: response });
    } catch (error) {
        console.error("Error fetching pending refund details:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}