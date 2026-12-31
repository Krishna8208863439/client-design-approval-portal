import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create users
  const adminPass = await bcrypt.hash("Admin@1234", 12);
  const designerPass = await bcrypt.hash("Designer@1234", 12);
  const clientPass = await bcrypt.hash("Client@1234", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@portal.dev" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@portal.dev",
      password: adminPass,
      role: "ADMIN",
    },
  });

  const designer = await prisma.user.upsert({
    where: { email: "designer@portal.dev" },
    update: {},
    create: {
      name: "Alex Designer",
      email: "designer@portal.dev",
      password: designerPass,
      role: "DESIGNER",
    },
  });

  const client = await prisma.user.upsert({
    where: { email: "client@portal.dev" },
    update: {},
    create: {
      name: "Sam Client",
      email: "client@portal.dev",
      password: clientPass,
      role: "CLIENT",
    },
  });

  // Create a project
  const project = await prisma.project.upsert({
    where: { id: "seed-project-1" },
    update: {},
    create: {
      id: "seed-project-1",
      name: "Brand Redesign 2026",
      description: "Full brand identity redesign including logo, colors, and typography.",
      designerId: designer.id,
    },
  });

  // Add client to project
  await prisma.projectClient.upsert({
    where: { projectId_userId: { projectId: project.id, userId: client.id } },
    update: {},
    create: { projectId: project.id, userId: client.id },
  });

  // Create a sample design
  await prisma.design.upsert({
    where: { id: "seed-design-1" },
    update: {},
    create: {
      id: "seed-design-1",
      title: "Homepage Wireframe",
      description: "Initial wireframe for the new homepage layout.",
      fileUrl: "https://via.placeholder.com/1200x800/4f46e5/ffffff?text=Homepage+Wireframe",
      fileType: "image/png",
      projectId: project.id,
      status: "PENDING",
    },
  });

  console.log("✅ Seed complete");
  console.log("");
  console.log("Test accounts:");
  console.log("  Admin:    admin@portal.dev    / Admin@1234");
  console.log("  Designer: designer@portal.dev / Designer@1234");
  console.log("  Client:   client@portal.dev   / Client@1234");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
