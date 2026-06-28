const { createClient } = require('@supabase/supabase-js');

// Load settings from .env.local
const supabaseUrl = 'https://iozwrcoztnkgblvitebz.supabase.co';
const serviceRoleKey = 'your-supabase-service-role-key';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const seedUsers = [
  {
    id: 'a0e0a0e0-0000-0000-0000-000000000001',
    phone: '0657504902',
    email: '0657504902@itc.local',
    password: '123456',
    role: 'superadmin',
    full_name: 'المدير العام'
  },
  {
    id: 'a0e0a0e0-0000-0000-0000-000000000002',
    phone: '0666666666',
    email: '0666666666@itc.local',
    password: '123456',
    role: 'secretary',
    full_name: 'فاطمة (سكرتيرة)'
  },
  {
    id: 'a0e0a0e0-0000-0000-0000-000000000003',
    phone: '0777777777',
    email: '0777777777@itc.local',
    password: '123456',
    role: 'teacher',
    full_name: 'أستاذ أحمد'
  },
  {
    id: 'b0f0b0f0-0000-0000-0000-000000000001',
    phone: '0111111111',
    email: '0111111111@itc.local',
    password: '123456',
    role: 'student',
    full_name: 'الطالب محمد'
  }
];

async function run() {
  console.log('Fetching remote users...');
  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers({
    perPage: 1000
  });

  if (listError) {
    console.error('Error listing users:', listError);
    return;
  }

  console.log(`Found ${users.length} existing users on the remote server.`);

  for (const userSpec of seedUsers) {
    // Try to find if user already exists either by ID, email, or phone
    const existingUser = users.find(u => 
      u.id === userSpec.id || 
      u.email === userSpec.email || 
      u.phone === userSpec.phone
    );

    if (existingUser) {
      console.log(`Updating existing user: ${userSpec.role} - ID: ${existingUser.id}`);
      const { data, error } = await supabase.auth.admin.updateUserById(existingUser.id, {
        email: userSpec.email,
        password: userSpec.password,
        email_confirm: true,
        app_metadata: { role: userSpec.role },
        user_metadata: { full_name: userSpec.full_name }
      });

      if (error) {
        console.error(`Failed to update ${userSpec.role}:`, error.message);
      } else {
        console.log(`Successfully updated ${userSpec.role}.`);
      }
    } else {
      console.log(`Creating new user: ${userSpec.role} (${userSpec.email})`);
      const { data, error } = await supabase.auth.admin.createUser({
        id: userSpec.id,
        email: userSpec.email,
        password: userSpec.password,
        email_confirm: true,
        app_metadata: { role: userSpec.role },
        user_metadata: { full_name: userSpec.full_name }
      });

      if (error) {
        console.error(`Failed to create ${userSpec.role}:`, error.message);
      } else {
        console.log(`Successfully created ${userSpec.role}.`);
      }
    }
  }

  console.log('Seeding process complete!');
}

run();
