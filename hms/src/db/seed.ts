import { eq } from "drizzle-orm";
import { db, pgClient } from "./index";
import {
  appointments,
  departments,
  doctorAvailability,
  doctorProfiles,
  hospitalServices,
  user,
} from "./schema";

function formatDateOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function findNextOpenDayOffset(
  activeDays: number[],
  minOffset: number
): number {
  for (let i = minOffset; i <= minOffset + 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    if (activeDays.includes(d.getDay())) {
      return i;
    }
  }
  return minOffset;
}

export async function seedDatabase() {
  console.log("Seeding Hospital Management System (Group A) database...");

  // 1. Seed Users (1 Admin, 1 Receptionist, 3 Doctors, 2 Patients)
  const seedUsers = [
    {
      id: "user-admin-1",
      name: "Evelyn Mercer",
      email: "admin@hospital.local",
      emailVerified: true,
      role: "admin" as const,
      phone: "+1-555-0100",
    },
    {
      id: "user-receptionist-1",
      name: "Clara Vance",
      email: "reception@hospital.local",
      emailVerified: true,
      role: "receptionist" as const,
      phone: "+1-555-0101",
    },
    {
      id: "user-doctor-1",
      name: "Dr. Marcus Sterling",
      email: "m.sterling@hospital.local",
      emailVerified: true,
      role: "doctor" as const,
      phone: "+1-555-0201",
    },
    {
      id: "user-doctor-2",
      name: "Dr. Elena Rostova",
      email: "e.rostova@hospital.local",
      emailVerified: true,
      role: "doctor" as const,
      phone: "+1-555-0202",
    },
    {
      id: "user-doctor-3",
      name: "Dr. Samuel Okafor",
      email: "s.okafor@hospital.local",
      emailVerified: true,
      role: "doctor" as const,
      phone: "+1-555-0203",
    },
    {
      id: "user-patient-1",
      name: "Liam Henderson",
      email: "liam.henderson@patient.local",
      emailVerified: true,
      role: "patient" as const,
      phone: "+1-555-0301",
    },
    {
      id: "user-patient-2",
      name: "Sophia Alverez",
      email: "sophia.alverez@patient.local",
      emailVerified: true,
      role: "patient" as const,
      phone: "+1-555-0302",
    },
  ];

  for (const u of seedUsers) {
    await db
      .insert(user)
      .values(u)
      .onConflictDoUpdate({
        target: user.id,
        set: {
          name: u.name,
          email: u.email,
          role: u.role,
          phone: u.phone,
          updatedAt: new Date(),
        },
      });
  }

  // 2. Seed Departments
  const departmentSeeds = [
    {
      name: "Cardiology",
      description:
        "Comprehensive heart and vascular diagnostics, preventive care, and interventional cardiology.",
    },
    {
      name: "Neurology",
      description:
        "Evaluation and treatment of brain, spinal cord, and peripheral nervous system disorders.",
    },
    {
      name: "Pediatrics",
      description:
        "Primary and specialized medical care for infants, children, and adolescents.",
    },
    {
      name: "Orthopedics",
      description:
        "Musculoskeletal care covering joint health, sports injuries, and fracture recovery.",
    },
  ];

  const deptMap = new Map<string, string>();
  for (const dept of departmentSeeds) {
    const existing = await db
      .select()
      .from(departments)
      .where(eq(departments.name, dept.name))
      .limit(1);

    if (existing.length > 0) {
      deptMap.set(dept.name, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(departments)
        .values(dept)
        .returning({ id: departments.id });
      deptMap.set(dept.name, inserted.id);
    }
  }

  // 3. Seed Hospital Services
  const existingServices = await db.select().from(hospitalServices).limit(1);
  if (existingServices.length === 0) {
    await db.insert(hospitalServices).values([
      {
        departmentId: deptMap.get("Cardiology")!,
        name: "12-Lead Electrocardiogram (ECG)",
        description: "Rapid cardiac rhythm and electrical activity screening.",
        durationMinutes: 30,
        fee: 120,
        isActive: true,
      },
      {
        departmentId: deptMap.get("Cardiology")!,
        name: "Echocardiogram Consultation",
        description: "Ultrasound imaging of heart valves and chambers.",
        durationMinutes: 45,
        fee: 240,
        isActive: true,
      },
      {
        departmentId: deptMap.get("Neurology")!,
        name: "Migraine & Headache Assessment",
        description: "Targeted neurological workup and preventive therapy plan.",
        durationMinutes: 30,
        fee: 180,
        isActive: true,
      },
      {
        departmentId: deptMap.get("Pediatrics")!,
        name: "Well-Child Annual Checkup",
        description: "Growth milestones, developmental screening, and immunizations.",
        durationMinutes: 30,
        fee: 110,
        isActive: true,
      },
      {
        departmentId: deptMap.get("Orthopedics")!,
        name: "Sports Injury & Joint Evaluation",
        description: "Physical mobility assessment and rehabilitation planning.",
        durationMinutes: 30,
        fee: 165,
        isActive: true,
      },
    ]);
  }

  // 4. Seed Doctor Profiles
  const doctorSeeds = [
    {
      userId: "user-doctor-1",
      departmentId: deptMap.get("Cardiology")!,
      specialization: "Interventional Cardiology",
      consultationRoom: "Suite 204-A",
      consultationFee: 180,
      bio: "Board-certified cardiologist with 14 years of experience in preventive heart care and echocardiography.",
    },
    {
      userId: "user-doctor-2",
      departmentId: deptMap.get("Neurology")!,
      specialization: "Clinical Neurophysiology",
      consultationRoom: "Suite 310-B",
      consultationFee: 200,
      bio: "Specializes in migraine disorders, epilepsy management, and diagnostic neuroimaging.",
    },
    {
      userId: "user-doctor-3",
      departmentId: deptMap.get("Pediatrics")!,
      specialization: "General & Adolescent Pediatrics",
      consultationRoom: "Suite 108-C",
      consultationFee: 130,
      bio: "Dedicated to family-centered pediatric care, immunization guidance, and childhood wellness.",
    },
  ];

  const doctorMap = new Map<string, string>();
  for (const doc of doctorSeeds) {
    const existing = await db
      .select()
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, doc.userId))
      .limit(1);

    if (existing.length > 0) {
      doctorMap.set(doc.userId, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(doctorProfiles)
        .values(doc)
        .returning({ id: doctorProfiles.id });
      doctorMap.set(doc.userId, inserted.id);
    }
  }

  const doc1Id = doctorMap.get("user-doctor-1")!;
  const doc2Id = doctorMap.get("user-doctor-2")!;
  const doc3Id = doctorMap.get("user-doctor-3")!;

  // 5. Seed Weekly Availability (Mon-Fri + Sat morning for Doc 3)
  const existingAvail = await db.select().from(doctorAvailability).limit(1);
  if (existingAvail.length === 0) {
    const availabilityRows = [
      // Dr. Marcus Sterling: Mon-Fri 09:00-17:00 (30m) + Sat 09:00-13:00
      ...[1, 2, 3, 4, 5].map((dayOfWeek) => ({
        doctorId: doc1Id,
        dayOfWeek,
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 30,
        isActive: true,
      })),
      {
        doctorId: doc1Id,
        dayOfWeek: 6,
        startTime: "09:00",
        endTime: "13:00",
        slotDurationMinutes: 30,
        isActive: true,
      },
      // Dr. Elena Rostova: Mon-Fri 08:30-16:30 (30m)
      ...[1, 2, 3, 4, 5].map((dayOfWeek) => ({
        doctorId: doc2Id,
        dayOfWeek,
        startTime: "08:30",
        endTime: "16:30",
        slotDurationMinutes: 30,
        isActive: true,
      })),
      // Dr. Samuel Okafor: Sun-Thu 09:00-17:00 (20m) + Fri 09:00-13:00
      ...[0, 1, 2, 3, 4].map((dayOfWeek) => ({
        doctorId: doc3Id,
        dayOfWeek,
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 20,
        isActive: true,
      })),
      {
        doctorId: doc3Id,
        dayOfWeek: 5,
        startTime: "09:00",
        endTime: "13:00",
        slotDurationMinutes: 20,
        isActive: true,
      },
    ];
    await db.insert(doctorAvailability).values(availabilityRows);
  }

  // 6. Seed Sample Appointments (if empty)
  const existingAppointments = await db.select().from(appointments).limit(1);
  if (existingAppointments.length === 0) {
    const doc1NextOffset = findNextOpenDayOffset([1, 2, 3, 4, 5, 6], 1);
    const doc1FutureOffset = findNextOpenDayOffset([1, 2, 3, 4, 5, 6], doc1NextOffset + 2);
    const doc2NextOffset = findNextOpenDayOffset([1, 2, 3, 4, 5], 1);
    const doc3TodayOrNext = findNextOpenDayOffset([0, 1, 2, 3, 4, 5], 0);
    const pastOffset1 = -3;
    const pastOffset2 = -7;

    await db.insert(appointments).values([
      {
        patientId: "user-patient-1",
        doctorId: doc1Id,
        bookedByUserId: "user-patient-1",
        appointmentDate: formatDateOffset(doc1NextOffset),
        startTime: "10:00",
        endTime: "10:30",
        reasonForVisit: "Routine blood pressure check and ECG review",
        status: "CONFIRMED",
        consultationNotes: null,
      },
      {
        patientId: "user-patient-2",
        doctorId: doc1Id,
        bookedByUserId: "user-receptionist-1",
        appointmentDate: formatDateOffset(doc1FutureOffset),
        startTime: "11:00",
        endTime: "11:30",
        reasonForVisit: "Walk-in referral for mild palpitations",
        status: "PENDING",
        consultationNotes: null,
      },
      {
        patientId: "user-patient-1",
        doctorId: doc2Id,
        bookedByUserId: "user-patient-1",
        appointmentDate: formatDateOffset(doc2NextOffset),
        startTime: "09:30",
        endTime: "10:00",
        reasonForVisit: "Recurring tension headaches over the last two weeks",
        status: "PENDING",
        consultationNotes: null,
      },
      {
        patientId: "user-patient-2",
        doctorId: doc3Id,
        bookedByUserId: "user-receptionist-1",
        appointmentDate: formatDateOffset(doc3TodayOrNext),
        startTime: "14:00",
        endTime: "14:20",
        reasonForVisit: "Pediatric vaccination schedule consultation",
        status: "CONFIRMED",
        consultationNotes: null,
      },
      {
        patientId: "user-patient-1",
        doctorId: doc1Id,
        bookedByUserId: "user-patient-1",
        appointmentDate: formatDateOffset(pastOffset1),
        startTime: "14:00",
        endTime: "14:30",
        reasonForVisit: "Annual cardiac wellness exam",
        status: "COMPLETED",
        consultationNotes:
          "Vitals stable (118/76 mmHg). Resting ECG normal sinus rhythm. Follow up in 6 months.",
      },
      {
        patientId: "user-patient-2",
        doctorId: doc2Id,
        bookedByUserId: "user-patient-2",
        appointmentDate: formatDateOffset(pastOffset2),
        startTime: "15:00",
        endTime: "15:30",
        reasonForVisit: "Follow-up sleep & neurology screening",
        status: "CANCELLED",
        consultationNotes: null,
      },
    ]);
  }

  console.log("Seed completed successfully.");
}

const isDirectExecution =
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isDirectExecution) {
  seedDatabase()
    .then(async () => {
      await pgClient.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Failed to seed database:", err);
      await pgClient.end();
      process.exit(1);
    });
}
