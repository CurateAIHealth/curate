import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  const {
    Client_Id,
    HCA_Id,
    HCA_Name,
    name,
    email,
    contact,
    location,
    HCAContact,
    TimeSheet,
    ClientAttendance,
    TerminatedTimeSheet,
    ServiceState,
    otp,
    Month,
    ServiceCharge,
    StartDate,
    EndDate,
    UpdatedCareTakerStatus,
    loggedInEmail,
    selectedReason,
    otherReason,
    terminationDate,
    terminationTime,
  } = req.body;

  if (!Client_Id || !HCA_Id || Month == null) {
    return res.status(400).json({
      success: false,
      message: "Client, HCP, or deployment month information is missing.",
    });
  }

  const cluster = await clientPromise;
  const session = cluster.startSession();

  try {
    await session.withTransaction(async () => {
      const db = cluster.db("CurateInformation");

      const registration = db.collection("Registration");
      const completeRegistration = db.collection(
        "CompliteRegistrationInformation"
      );
      const deployment = db.collection("Deployment");
      const reasons = db.collection("TerminationandReplacementReasons");
      const termination = db.collection("Termination");

      // STEP 1: Update HCP status
      const finalCareTakerStatus =
        UpdatedCareTakerStatus?.trim() || "Bench";

      const updateRegistration = await registration.updateOne(
        { userId: HCA_Id },
        {
          $set: {
            CurrentStatus: finalCareTakerStatus,
            UpdatedAt: new Date(),
          },
          $push: {
            StatusHistory: {
              Date: new Date().toLocaleDateString("en-IN"),
              UpdatedBy: loggedInEmail,
            }as any,
          },
        },
        { session }
      );

      if (updateRegistration.matchedCount === 0) {
        throw new Error("User not found in Registration collection");
      }

      await completeRegistration.updateOne(
        { "HCAComplitInformation.UserId": HCA_Id },
        {
          $set: {
            "HCAComplitInformation.CurrentStatus": finalCareTakerStatus,
            "HCAComplitInformation.UpdatedAt": new Date(),
          },
          ...(finalCareTakerStatus !== "Active" && {
            $unset: {
              "HCAComplitInformation.Status": "",
            },
          }),
        },
        {
          upsert: true,
          session,
        }
      );

      // STEP 2: Update client verification status
      const updateClient = await registration.updateOne(
        { userId: Client_Id },
        {
          $set: {
            ClientStatus: "Lost",
          },
        },
        { session }
      );

      // Preserve your existing modifiedCount condition.
      if (updateClient.modifiedCount === 0) {
        throw new Error(
          "Unable to process the request. Please check the client's status — they may already be marked as Lost."
        );
      }

      // STEP 3: Delete deployment
      const deleteDeployment = await deployment.deleteOne(
        {
          ClientId: Client_Id,
          HCAId: HCA_Id,
          Month,
        },
        { session }
      );

      if (deleteDeployment.deletedCount === 0) {
        throw new Error(
          "No timesheets found with the given ClientId."
        );
      }

      // STEP 4: Save termination reason
      // Keep the same argument-to-field mapping as your existing PostReason.
      await reasons.insertOne(
        {
          HCA_id: Client_Id,
          Client_Id: HCA_Id,
          Reason: selectedReason,
          EnterdReason: otherReason,
          ReplacementDate: terminationDate,
          ReplacementTime: terminationTime,
        },
        { session }
      );

      // STEP 5: Save termination details
      const terminationResult = await termination.insertOne(
        {
          ClientId: Client_Id,
          HCAid: HCA_Id,
          HCAName: HCA_Name,
          ClientName: name,
          ClientEmail: email,
          ClientContact: contact,
          Adress: location,
          HCAContact,
          Attendence: TerminatedTimeSheet,
          ClientAttendance,
          StartDate,
          ServiceCharge,
          EndDate,
          TerminationDate: new Date().toLocaleDateString("en-IN"),
          ServiceState,
          OTPValidations: otp,
          Month,
        },
        { session }
      );

      // Keep TimeSheet in the request for compatibility with your
      // existing function signature. It was not inserted by that function.
      if (!terminationResult.insertedId) {
        throw new Error("Failed to save termination details.");
      }
    });

    return res.status(200).json({
      success: true,
      message: "Termination completed successfully.",
    });
  } catch (error: any) {
    console.error("CompleteTermination API Error:", error);

    return res.status(500).json({
      success: false,
      message: error?.message || "Termination failed. Please try again.",
    });
  } finally {
    await session.endSession();
  }
}