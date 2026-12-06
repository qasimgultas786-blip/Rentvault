let currentMode = 'login';
let currentUser = null;
let currentProfile = null;

function switchAuthTab(mode) {
  currentMode = mode;
  const signupFields = document.getElementById('signup-fields');
  const btn = document.getElementById('auth-btn');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');

  if (mode === 'signup') {
    signupFields.classList.remove('hidden');
    btn.textContent = 'Create RentVault Account';
    tabSignup.className = 'w-1/2 py-2 text-sm font-medium rounded-md bg-emerald-500 text-slate-950';
    tabLogin.className = 'w-1/2 py-2 text-sm font-medium rounded-md text-slate-400';
  } else {
    signupFields.classList.add('hidden');
    btn.textContent = 'Login';
    tabLogin.className = 'w-1/2 py-2 text-sm font-medium rounded-md bg-emerald-500 text-slate-950';
    tabSignup.className = 'w-1/2 py-2 text-sm font-medium rounded-md text-slate-400';
  }
}

async function handleAuth(e) {
  e.preventDefault();
  const msg = document.getElementById('auth-msg');
  msg.textContent = 'Processing...';

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (currentMode === 'signup') {
    const full_name = document.getElementById('full_name').value.trim();
    const phone_whatsapp = document.getElementById('phone_whatsapp').value.trim();
    const role = document.getElementById('role').value;

    const { error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name, phone_whatsapp, role } }
    });

    if (error) {
      msg.textContent = error.message;
    } else {
      msg.textContent = 'Account created! You can now login.';
      switchAuthTab('login');
    }
  } else {
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      msg.textContent = error.message;
    } else {
      msg.textContent = '';
      checkSession();
    }
  }
}

async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
    document.getElementById('nav-actions').classList.add('hidden');
    return;
  }

  currentUser = session.user;
  const { data: profile } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();

  currentProfile = profile;
  document.getElementById('auth-section').classList.add('hidden');
  document.getElementById('dashboard-section').classList.remove('hidden');
  document.getElementById('nav-actions').classList.remove('hidden');
  document.getElementById('user-badge').textContent = `${profile.role} Portal`;
  document.getElementById('welcome-title').textContent = `Assalam-o-Alaikum, ${profile.full_name}`;

  renderDashboard(profile.role);
}

async function renderDashboard(role) {
  const actions = document.getElementById('quick-actions');
  const content = document.getElementById('dashboard-content');
  actions.innerHTML = '';
  content.innerHTML = '';

  if (role === 'owner' || role === 'admin') {
    actions.innerHTML = `
      <button onclick="addPropertyPrompt()" class="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400">+ Add Property</button>
    `;

    const { data: properties } = await supabaseClient.from('properties').select('*');
    const { data: rents } = await supabaseClient.from('rent_records').select('*').order('due_date', { ascending: false });

    content.innerHTML = `
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 class="text-lg font-bold text-white mb-4">Your Properties (${properties?.length || 0})</h3>
        <div class="space-y-3">
          ${(properties && properties.length) ? properties.map(p => `
            <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <div>
                <p class="font-semibold text-white">${p.name}</p>
                <p class="text-xs text-slate-400">${p.address}, ${p.city}</p>
              </div>
              <span class="text-xs text-emerald-400 font-medium">Active</span>
            </div>
          `).join('') : '<p class="text-sm text-slate-500">No properties added yet. Click "+ Add Property" to begin.</p>'}
        </div>
      </div>

      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 class="text-lg font-bold text-white mb-4">Rent Ledger & Receipts (${rents?.length || 0})</h3>
        <div class="space-y-3">
          ${(rents && rents.length) ? rents.map(r => `
            <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <div>
                <p class="font-semibold text-white">PKR ${r.total_amount_pkr}</p>
                <p class="text-xs text-slate-400">Due: ${r.due_date} • Status: ${r.status}</p>
              </div>
              <button onclick="sendWhatsAppReminder('${r.total_amount_pkr}', '${r.due_date}')" class="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">WhatsApp</button>
            </div>
          `).join('') : '<p class="text-sm text-slate-500">No rent records generated yet.</p>'}
        </div>
      </div>
    `;
  } else {
    const { data: rents } = await supabaseClient.from('rent_records').select('*').eq('tenant_id', currentUser.id);
    content.innerHTML = `
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:col-span-2">
        <h3 class="text-lg font-bold text-white mb-4">My Rent Invoices & Digital Receipts</h3>
        <div class="space-y-3">
          ${(rents && rents.length) ? rents.map(r => `
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <div>
                <p class="font-semibold text-white">PKR ${r.total_amount_pkr}</p>
                <p class="text-xs text-slate-400">Due Date: ${r.due_date}</p>
              </div>
              <span class="text-xs px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 uppercase">${r.status}</span>
            </div>
          `).join('') : '<p class="text-sm text-slate-500">No active tenancy or invoices assigned yet.</p>'}
        </div>
      </div>
    `;
  }
}

async function addPropertyPrompt() {
  const name = prompt('Property / Building Name (e.g. Clifton Heights):');
  if (!name) return;
  const address = prompt('Full Address:');
  const city = prompt('City:', 'Karachi');

  const { error } = await supabaseClient.from('properties').insert({
    owner_id: currentUser.id,
    name,
    address: address || 'Main Boulevard',
    city: city || 'Karachi'
  });

  if (error) alert(error.message);
  else renderDashboard(currentProfile.role);
}

function sendWhatsAppReminder(amount, dueDate) {
  const text = encodeURIComponent(`Assalam-o-Alaikum! Reminder from RentVault: Your monthly rent of PKR ${amount} is due on ${dueDate}. Please pay on time to receive your verified digital receipt.`);
  window.open(`https://wa.me/?text=${text}`, '_blank');
}

async function logout() {
  await supabaseClient.auth.signOut();
  checkSession();
}

checkSession();
