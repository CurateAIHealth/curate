import { formatIndianDate } from "@/Lib/Actions";
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


export const config = {
  api: {
    bodyParser: {
      sizeLimit: "1mb",
    },
  },
};

type ApiResponse = {
  success: boolean;
  message: string;
  deployment?: any;
  invoice?: any;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  const {
    ExtendInfo,
    selectedDate,
    selectedEndDate,
    serviceCharge,
    loggedInEmail,
    TimeStamp,
    SearchMonth,
    SearchYear,
  } = req.body;

  if (
    !ExtendInfo?.Client_Id ||
    !ExtendInfo?.HCA_Id ||
    !selectedDate ||
    !selectedEndDate
  ) {
    return res.status(400).json({
      success: false,
      message: "Required information is missing",
    });
  }

  const startDate = new Date(`${selectedDate}T00:00:00.000Z`);
  const endDate = new Date(`${selectedEndDate}T00:00:00.000Z`);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate < startDate
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid date range",
    });
  }

  const client = await clientPromise;
  const db = client.db("CurateInformation");

  const session = client.startSession();

  try {
    let result: ApiResponse | undefined;

    await session.withTransaction(async () => {
      // 1. Read registration
      const registration = await db
        .collection("Registration")
        .findOne(
          { userId: ExtendInfo.Client_Id },
          { session }
        );

      if (!registration) {
        throw new Error("CLIENT_NOT_FOUND");
      }

      // Use your existing decrypt helper here.
      // Keep the same encrypted-field handling as GetUserInformation.
      const GetInfo = registration;

      const CareTakerCharges =
        serviceCharge || GetInfo?.serviceCharges;

      if (
        !Number.isFinite(Number(CareTakerCharges)) ||
        Number(CareTakerCharges) <= 0
      ) {
        throw new Error("INVALID_SERVICE_CHARGE");
      }

      // 2. Prevent duplicate deployment
      const existingDeployment = await db
        .collection("Deployment")
        .findOne(
          {
            ClientId: ExtendInfo.Client_Id,
            HCAId: ExtendInfo.HCA_Id,
            StartDate: startDate,
          },
          { session }
        );

      if (existingDeployment) {
        throw new Error("DUPLICATE_DEPLOYMENT");
      }

      // 3. Update service price
      await db.collection("Deployment").updateOne(
        { ClientId: ExtendInfo.Client_Id },
        {
          $set: {
            CareTakerPrice: CareTakerCharges,
            UpdatedAt: new Date(),
          },
        },
        { session }
      );

      // 4. Prepare attendance
      const attendance = [
        {
          dateKey: selectedDate,
          AttendenceDate: startDate,
          HCPAttendence: true,
          AdminAttendece: true,
          UpdatedBy: loggedInEmail || "Unknown",
        },
      ];

      const ClientAttendece = [
        {
          AttendenceDate: startDate.getUTCDate(),
          AttendeceStatus: "Present",
          UpdatedBy: loggedInEmail || "Unknown",
        },
      ];

      // 5. Insert deployment
      const deploymentData = {
        StartDate:formatIndianDate(startDate),
        EndDate: formatIndianDate(endDate),
        Status: "Active",
        ClientId: ExtendInfo.Client_Id,
        HCAId: ExtendInfo.HCA_Id,
        ClientName: ExtendInfo.name,
        patientName: ExtendInfo.PatientName,
        patientPhone: ExtendInfo.Patient_PhoneNumber,
        ClientContact: ExtendInfo.contact,
        Address: ExtendInfo.Address,
        HCAName: ExtendInfo.HCA_Name,
        HCAContact: ExtendInfo.HCAContact,
        referralName: ExtendInfo.RreferralName,
        hcpSource: "Google",
        provider: "Not Provided",
        payTerms: "PP",
        cTotal: "21000",
        cPay: "700",
        hcpTotal: "1800",
        hcpPay: CareTakerCharges,
        Month: `${startDate.getUTCFullYear()}-${String(
          startDate.getUTCMonth() + 1
        ).padStart(2, "0")}`,
        Attendance: attendance,
        UpdatedBy: TimeStamp,
        invoice: "",
        Type: ExtendInfo.Type,
        CareTakerPrice: CareTakerCharges,
        ClientAttendece,
        ServiceState: ExtendInfo.ServiceState,
        ValidationData: {},
        PDRStatus: true,
      };

      const deploymentResult = await db
        .collection("Deployment")
        .insertOne(deploymentData, { session });

      // 6. Generate invoice number
      // This preserves the existing count-based format.
      const invoiceCount = await db
        .collection("Invoices")
        .countDocuments({}, { session });

      const invoiceNo =
        `#INV_${invoiceCount + 1}_${SearchMonth}_${SearchYear}`;

      // 7. Insert invoice
      const invoiceData = {
        Invoice: invoiceNo,
        DeployDate: formatIndianDate(startDate),
        ClienId: ExtendInfo.Client_Id,
        HCA_Id: ExtendInfo.HCA_Id,
        HCA_Name: ExtendInfo.HCA_Name,
        SeriviceStartDate: formatIndianDate(startDate),
        ServiceEndDate: formatIndianDate(endDate),
        Adress: ExtendInfo.Address,
        ClientName: ExtendInfo.name,
        Patient: ExtendInfo.PatientName,
        contact: ExtendInfo.contact,
        Email: ExtendInfo.email,
        AdvanceReceived: 0,
        CareTakeChare: CareTakerCharges,
        MonthlyPayment: false,
        RegistrationFee: 0,
        status: "Draft",
        PaymentStatus: false,
        ServiceState: ExtendInfo.ServiceState,
      };

      const invoiceResult = await db
        .collection("Invoices")
        .insertOne(invoiceData, { session });

      result = {
        success: true,
        message: "Service Successfully Extended.",
        deployment: {
          ...deploymentData,
          _id: deploymentResult.insertedId.toString(),
        },
        invoice: {
          ...invoiceData,
          _id: invoiceResult.insertedId.toString(),
        },
      };
    }, {
      readPreference: "primary",
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
    });

    return res.status(200).json(
      result ?? {
        success: false,
        message: "Operation did not complete",
      }
    );
  } catch (error: any) {
    console.error("ExtendTimeSheet API Error:", error);

    if (error.message === "DUPLICATE_DEPLOYMENT") {
      return res.status(409).json({
        success: false,
        message: "Deployment already exists for this client and caretaker.",
      });
    }

    if (error.message === "CLIENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    if (error.message === "INVALID_SERVICE_CHARGE") {
      return res.status(400).json({
        success: false,
        message: "Invalid service charge.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to extend service. No changes were committed.",
    });
  } finally {
    await session.endSession();
  }
}