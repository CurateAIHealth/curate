
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "DELETE") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  const session = (await clientPromise).startSession();

  try {
    const { ClientId, Month, HCA_Id, ImpValue } = req.body;

    if (!ClientId || !Month || !HCA_Id) {
      return res.status(400).json({
        success: false,
        message: "ClientId, Month and HCA_Id are required",
      });
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const TimeSheetCollection = db.collection("TimeSheet");
    const RegistrationCollection = db.collection("Registration");
    const CompliteCollection = db.collection(
      "CompliteRegistrationInformation"
    );

    let result: any = {};

    await session.withTransaction(async () => {

      // 1. Delete PDR
      const DeletePDR = await TimeSheetCollection.deleteOne(
        {
          ClientId,
          Month,
        },
        { session }
      );

      if (DeletePDR.deletedCount === 0) {
        throw new Error("PDR record not found");
      }

      // 2. Update HCA Registration status
      const updateRegistration = await RegistrationCollection.updateOne(
        { userId: HCA_Id },
        {
          $set: {
            CurrentStatus: "Bench",
            UpdatedAt: new Date(),
          },
          $push: {
            StatusHistory: {
              Date: new Date().toLocaleDateString("en-IN"),
              UpdatedBy: ImpValue || "Admin",
            },
          } as any,
        },
        { session }
      );

      if (updateRegistration.matchedCount === 0) {
        throw new Error("HCA not found in Registration");
      }

      // 3. Update Complete Registration status
      const updateComplite = await CompliteCollection.updateOne(
        { "HCAComplitInformation.UserId": HCA_Id },
        {
          $set: {
            "HCAComplitInformation.CurrentStatus": "Bench",
            "HCAComplitInformation.UpdatedAt": new Date(),
          },
          $unset: {
            "HCAComplitInformation.Status": "",
          },
        },
        { session }
      );

      if (updateComplite.matchedCount === 0) {
        throw new Error("HCA not found in Complete Registration");
      }

      // 4. Update Client status
      const UpdateClient = await RegistrationCollection.updateOne(
        { userId: ClientId },
        {
          $set: {
            ClientStatus: "Waiting List",
            UpdatedAt: new Date(),
          },
        },
        { session }
      );

      if (UpdateClient.matchedCount === 0) {
        throw new Error("Client not found in Registration");
      }

      // Store transaction results
      result = {
        deletedCount: DeletePDR.deletedCount,
        RegistrationUpdated: updateRegistration.modifiedCount,
        CompleteInfoUpdated: updateComplite.modifiedCount,
        ClientUpdated: UpdateClient.modifiedCount,
      };
    });

    return res.status(200).json({
      success: true,
      message: "PDR deleted and HCA and Client statuses updated successfully",
      ...result,
    });

  } catch (error: any) {
    console.error("Delete PDR Transaction Error:", error);

    return res.status(
      error.message === "PDR record not found" ? 404 :
      error.message.includes("not found") ? 404 : 500
    ).json({
      success: false,
      message: error.message || "Transaction failed. No changes were saved.",
    });

  } finally {
    await session.endSession();
  }
}
