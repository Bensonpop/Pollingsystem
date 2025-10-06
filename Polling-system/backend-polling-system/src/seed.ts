import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const authService = app.get(AuthService);

  try {
    console.log('🌱 Seeding database...');

    // Create admin user
    try {
      await authService.register({
        name: 'Admin User',
        email: 'admin@admin.com',
        password: 'admin',
        role: 'admin',
      });
      console.log('✅ Admin user created: admin@admin.com / admin');
    } catch (error: any) {
      if (error.message?.includes('already registered')) {
        console.log('⚠️  Admin user already exists');
      } else {
        throw error;
      }
    }

    // Create test user
    try {
      await authService.register({
        name: 'Test User',
        email: 'user@gmail.com',
        password: 'user@123',
        role: 'user',
      });
      console.log('✅ Test user created: user@gmail.com / user@123');
    } catch (error: any) {
      if (error.message?.includes('already registered')) {
        console.log('⚠️  Test user already exists');
      } else {
        throw error;
      }
    }

    // Create additional test users for private poll testing
    const additionalUsers = [
      { name: 'Alice Johnson', email: 'alice@test.com', password: 'test123', role: 'user' as const },
      { name: 'Bob Smith', email: 'bob@test.com', password: 'test123', role: 'user' as const },
      { name: 'Charlie Davis', email: 'charlie@test.com', password: 'test123', role: 'user' as const },
    ];

    for (const userData of additionalUsers) {
      try {
        await authService.register(userData);
        console.log(`✅ User created: ${userData.email} / test123`);
      } catch (error: any) {
        if (error.message?.includes('already registered')) {
          console.log(`⚠️  User ${userData.email} already exists`);
        } else {
          throw error;
        }
      }
    }

    console.log('\n🎉 Database seeding completed successfully!\n');
    console.log('Test credentials:');
    console.log('  Admin: admin@admin.com / admin');
    console.log('  User:  user@gmail.com / user@123');
    console.log('  Additional users: alice@test.com, bob@test.com, charlie@test.com / test123');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await app.close();
  }
}

bootstrap();
