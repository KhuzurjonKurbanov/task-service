import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const BCRYPT_SALT_ROUNDS = 10;

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create roles
  console.log('📋 Creating roles...');
  const userRole = await prisma.role.upsert({
    where: { name: 'user' },
    update: {},
    create: {
      name: 'user',
      description: 'Regular user with basic permissions',
    },
  });

  const managerRole = await prisma.role.upsert({
    where: { name: 'manager' },
    update: {},
    create: {
      name: 'manager',
      description: 'Manager with extended read permissions',
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: {
      name: 'admin',
      description: 'Administrator with full system access',
    },
  });

  console.log('✅ Roles created');

  // Create permissions
  console.log('🔐 Creating permissions...');
  const permissions = [
    // User permissions
    { resource: 'user', action: 'create', description: 'Create new users' },
    { resource: 'user', action: 'read', description: 'Read own user profile' },
    { resource: 'user', action: 'read:all', description: 'Read all user profiles' },
    { resource: 'user', action: 'update', description: 'Update own user profile' },
    { resource: 'user', action: 'update:all', description: 'Update any user profile' },
    { resource: 'user', action: 'delete', description: 'Delete users' },

    // Task permissions
    { resource: 'task', action: 'create', description: 'Create new tasks' },
    { resource: 'task', action: 'read:own', description: 'Read own tasks' },
    { resource: 'task', action: 'read:all', description: 'Read all tasks' },
    { resource: 'task', action: 'update:own', description: 'Update own tasks' },
    { resource: 'task', action: 'update:all', description: 'Update any tasks' },
    { resource: 'task', action: 'delete:own', description: 'Delete own tasks' },
    { resource: 'task', action: 'delete:all', description: 'Delete any tasks' },

    // Role permissions (admin only)
    { resource: 'role', action: 'create', description: 'Create new roles' },
    { resource: 'role', action: 'read', description: 'Read roles' },
    { resource: 'role', action: 'update', description: 'Update roles' },
    { resource: 'role', action: 'delete', description: 'Delete roles' },

    // Wildcard for admin
    { resource: '*', action: '*', description: 'All permissions (admin)' },
  ];

  const createdPermissions = [];
  for (const perm of permissions) {
    const permission = await prisma.permission.upsert({
      where: {
        resource_action: {
          resource: perm.resource,
          action: perm.action,
        },
      },
      update: {},
      create: perm,
    });
    createdPermissions.push(permission);
  }

  console.log('✅ Permissions created');

  // Assign permissions to roles
  console.log('🔗 Assigning permissions to roles...');

  // User role permissions
  const userPermissions = createdPermissions.filter(
    (p) =>
      (p.resource === 'task' && p.action.includes('own')) ||
      (p.resource === 'user' && (p.action === 'read' || p.action === 'update'))
  );

  for (const perm of userPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: userRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: userRole.id,
        permissionId: perm.id,
      },
    });
  }

  // Manager role permissions (user permissions + read:all)
  const managerPermissions = createdPermissions.filter(
    (p) =>
      (p.resource === 'task' && (p.action.includes('own') || p.action === 'read:all')) ||
      (p.resource === 'user' && (p.action === 'read' || p.action === 'update' || p.action === 'read:all'))
  );

  for (const perm of managerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: managerRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: managerRole.id,
        permissionId: perm.id,
      },
    });
  }

  // Admin role permissions (all permissions)
  const adminPermission = createdPermissions.find(
    (p) => p.resource === '*' && p.action === '*'
  );

  if (adminPermission) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: adminPermission.id,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: adminPermission.id,
      },
    });
  }

  console.log('✅ Permissions assigned to roles');

  // Create sample users
  console.log('👥 Creating sample users...');

  const hashedPassword = await bcrypt.hash('Password123!', BCRYPT_SALT_ROUNDS);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      userRoles: {
        create: {
          roleId: adminRole.id,
        },
      },
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@example.com' },
    update: {},
    create: {
      email: 'manager@example.com',
      password: hashedPassword,
      firstName: 'Manager',
      lastName: 'User',
      userRoles: {
        create: {
          roleId: managerRole.id,
        },
      },
    },
  });

  const regularUser = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      password: hashedPassword,
      firstName: 'Regular',
      lastName: 'User',
      userRoles: {
        create: {
          roleId: userRole.id,
        },
      },
    },
  });

  console.log('✅ Sample users created');

  // Create sample tasks
  console.log('📝 Creating sample tasks...');

  await prisma.task.createMany({
    data: [
      {
        title: 'Complete project documentation',
        description: 'Write comprehensive documentation for the API',
        priority: 'high',
        userId: adminUser.id,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
      {
        title: 'Review pull requests',
        description: 'Review and merge pending pull requests',
        priority: 'medium',
        userId: managerUser.id,
        isDone: true,
      },
      {
        title: 'Setup development environment',
        description: 'Install all necessary tools and dependencies',
        priority: 'high',
        userId: regularUser.id,
      },
      {
        title: 'Write unit tests',
        description: 'Add unit tests for the task module',
        priority: 'medium',
        userId: regularUser.id,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Sample tasks created');

  console.log('\n🎉 Seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log('  • Roles: user, manager, admin');
  console.log('  • Permissions: Comprehensive RBAC system');
  console.log('  • Users:');
  console.log('    - admin@example.com (password: Password123!)');
  console.log('    - manager@example.com (password: Password123!)');
  console.log('    - user@example.com (password: Password123!)');
  console.log('  • Sample tasks created');
  console.log('\n💡 Use these credentials to login and test the API!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
