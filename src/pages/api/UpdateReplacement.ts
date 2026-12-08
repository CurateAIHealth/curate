
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


type ApiResponse = {
  success: boolean;
  message: string;
  update?: any;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  const {
    Available_HCP,
    Exsting_HCP,
    UpdatedBy,
    ReplacementDate,
    ReplacementTime,
    ImpClientId,
    ImpMonth,
    ImpClientName,
    ImpStartDate,
    OTPValidationInfo,
    ImpReplacementInformation,
    ExistingHCPUpdatedStatus,
  } = req.body ?? {};
console.log("Received replacement request:", req.body);
  if (
    !Available_HCP?.userId ||
    !Exsting_HCP?.HCA_Id ||
    !ImpClientId ||
    !ImpMonth ||
    !ReplacementDate ||
    !ImpStartDate
  ) {
    return res.status(400).json({
      success: false,
      message: "Required replacement information is missing.",
    });
  }

  if (
    String(Available_HCP.userId) === String(Exsting_HCP.HCA_Id)
  ) {
    return res.status(400).json({
      success: false,
      message: "Existing and replacement HCP cannot be the same.",
    });
  }

  const replacementDate = new Date(ReplacementDate);

  if (Number.isNaN(replacementDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: "Invalid replacement date.",
    });
  }

  const dateKey = replacementDate.toISOString().split("T")[0];

  const [hours, minutes] = (ReplacementTime || "00:00")
    .split(":")
    .map(Number);

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid replacement time.",
    });
  }

  const totalMinutes = hours * 60 + minutes;
  const ELEVEN_THIRTY = 11 * 60 + 30;
  const THREE_PM = 15 * 60;

  const cluster = await clientPromise;
  const session = cluster.startSession();

  try {
    let transactionResult: any;

    await session.withTransaction(
      async () => {
        const db = cluster.db("CurateInformation");

        const deploymentCollection = db.collection("Deployment");
        const replacementCollection = db.collection("Replacement");
        const invoiceCollection = db.collection("Invoices");
        const reasonCollection = db.collection(
          "TerminationandReplacementReasons"
        );
        const registrationCollection = db.collection("Registration");
        const completeCollection = db.collection(
          "CompliteRegistrationInformation"
        );

        // 1. Save replacement reason
        await reasonCollection.insertOne(
          {
            ExistingHCP: Exsting_HCP.HCA_Id,
            AvailableHCP: Available_HCP.userId,
            Reason: req.body.selectedReason,
            EnterdReason: req.body.otherReason,
            ReplacementDate,
            ReplacementTime,
          },
          { session }
        );

        // 2. Update both HCPs in Registration and
        // CompliteRegistrationInformation.
        const updateHCPStatus = async (
          userId: string,
          updatedStatus: string
        ) => {
          const now = new Date();

          const registrationUpdate =
            await registrationCollection.updateOne(
              { userId },
              {
                $set: {
                  CurrentStatus: updatedStatus,
                  UpdatedAt: now,
                },
                $push: {
                  StatusHistory: {
                    Date: now.toLocaleDateString("en-IN"),
                    UpdatedBy: UpdatedBy || "",
                  },
                } as any,
              },
              { session }
            );

          if (registrationUpdate.matchedCount === 0) {
            throw new Error(
              `HCP ${userId} was not found in Registration.`
            );
          }

          const completeUpdate: any = {
            $set: {
              "HCAComplitInformation.CurrentStatus": updatedStatus,
              "HCAComplitInformation.UpdatedAt": now,
            },
          };

          if (updatedStatus !== "Active") {
            completeUpdate.$unset = {
              "HCAComplitInformation.Status": "",
            };
          }

          await completeCollection.updateOne(
            { "HCAComplitInformation.UserId": userId },
            completeUpdate,
            {
              session,
              upsert: true,
            }
          );
        };

        await updateHCPStatus(
          Exsting_HCP.HCA_Id,
          ExistingHCPUpdatedStatus?.trim() || "Bench"
        );

        await updateHCPStatus(
          Available_HCP.userId,
          "Active"
        );

        // 3. Read existing deployment for replacement history.
        const existingInfo: any =
          await deploymentCollection.findOne(
            {
              ClientId: ImpClientId,
              HCAId: Exsting_HCP.HCA_Id,
              Month: ImpMonth,
            },
            { session }
          );

        if (!existingInfo) {
          throw new Error(
            "Existing deployment was not found. Replacement was not saved."
          );
        }

        const {
          _id: existingDeploymentId,
          ...existingDeploymentInfo
        } = existingInfo;

        // 4. Old HCP attendance entry (replacement history).
        const attendanceEntry = {
          dateKey,
          AttendenceDate: replacementDate,
          HCPAttendence: totalMinutes >= ELEVEN_THIRTY,
          AdminAttendece: totalMinutes >= THREE_PM,
          UpdatedAt: replacementDate,
          UpdatedBy: UpdatedBy || "",
          Replacement: true,
        };

        // 5. New HCP attendance entry (new deployment).
        const newHCAAttendance = {
          dateKey,
          AttendenceDate: replacementDate,
          HCPAttendence: totalMinutes < THREE_PM,
          AdminAttendece: totalMinutes < ELEVEN_THIRTY,
          Client_Id: ImpClientId,
          Client_Name: ImpClientName,
          HCA_Id: Available_HCP.userId,
          HCA_Name: Available_HCP.FirstName,
          UpdatedAt: replacementDate,
          UpdatedBy: UpdatedBy || "",
        };

        // Preserve existing attendance up to the replacement date.
        const updatedAttendance = Array.isArray(
          existingInfo.Attendance
        )
          ? (() => {
              const attendance = existingInfo.Attendance.filter(
                (item: any) => {
                  const itemDate =
                    item.dateKey ||
                    new Date(item.AttendenceDate)
                      .toISOString()
                      .split("T")[0];

                  return itemDate <= dateKey;
                }
              );

              const index = attendance.findIndex(
                (item: any) => {
                  const itemDate =
                    item.dateKey ||
                    new Date(item.AttendenceDate)
                      .toISOString()
                      .split("T")[0];

                  return itemDate === dateKey;
                }
              );

              if (index !== -1) {
                attendance[index] = {
                  ...attendance[index],
                  ...attendanceEntry,
                };
              } else {
                attendance.push(attendanceEntry);
              }

              return attendance;
            })()
          : [attendanceEntry];

        // 6. Insert replacement history.
        const replacementData = {
          ...existingDeploymentInfo,
          Attendance: updatedAttendance,
          ReplacedAt: new Date(),
          NewHCAId: Available_HCP.userId,
          NewHCAName: Available_HCP.FirstName,
          NewHCAContact: Available_HCP.Contact,
          ReplacementDate,
          ReplacementTime,
          OTPValidationInfo,
          ReplacementInformation: ImpReplacementInformation,
          Month: ImpMonth,
        };

        await replacementCollection.insertOne(
          replacementData,
          { session }
        );

        // 7. Update Deployment.
        const deploymentUpdate =
          await deploymentCollection.updateOne(
            {
              HCAId: Exsting_HCP.HCA_Id,
              ClientId: ImpClientId,
              Month: Exsting_HCP.Month,
            },
            {
              $set: {
                HCAId: Available_HCP.userId,
                HCAName: Available_HCP.FirstName,
                HCAContact: Available_HCP.Contact,
                ReplacementDate: dateKey,
                Replacement: true,
                Status: "Active",
                Attendance: [newHCAAttendance],
              },
            },
            { session }
          );

        if (deploymentUpdate.matchedCount === 0) {
          throw new Error(
            "Deployment update failed. No matching deployment found."
          );
        }

        // 8. Update existing invoice.
        const invoiceUpdate =
          await invoiceCollection.updateOne(
          {
  $or: [
    { HCA_Id: Exsting_HCP.HCA_Id },
    { HCAId: Exsting_HCP.HCA_Id },
  ],
  ClienId: ImpClientId,
  SeriviceStartDate: ImpStartDate,
},
            {
              $set: {
                HCA_Id: Available_HCP.userId,
                HCA_Name: Available_HCP.FirstName,
              },
            },
            { session }
          );

        if (invoiceUpdate.matchedCount === 0) {
          throw new Error(
            "Invoice update failed. No matching invoice found."
          );
        }

        transactionResult = {
          success: true,
          deploymentMatched: deploymentUpdate.matchedCount,
          invoiceMatched: invoiceUpdate.matchedCount,
        };
      },
      {
        readPreference: "primary",
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      }
    );

    if (!transactionResult?.success) {
      throw new Error("Replacement transaction did not complete.");
    }

    return res.status(200).json({
      success: true,
      message: "Replacement updated successfully.",
      update: transactionResult,
    });
  } catch (error: any) {
    console.error("Replacement transaction failed:", error);

    return res.status(400).json({
      success: false,
      message:
        error?.message || "Replacement transaction failed. No changes were committed.",
    });
  } finally {
    await session.endSession();
  }
}
