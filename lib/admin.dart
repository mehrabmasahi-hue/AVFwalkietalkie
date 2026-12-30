import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class Admin extends StatefulWidget {
  final String token;
  const Admin(this.token, {super.key});
  @override
  State<Admin> createState() => _Admin();
}

class _Admin extends State<Admin> {
  Map? o;
  Map s = {};
  List users = [];
  final notice = TextEditingController();

  Future<dynamic> call(String f, [Map<String, dynamic> a = const {}]) => Supabase.instance.client.rpc(f, params: {'p_token': widget.token, ...a});

  Future<void> load() async {
    try {
      final a = await call('sup_overview'), b = await call('sup_users'), c = await Supabase.instance.client.rpc('get_status');
      if (mounted) setState(() { o = a as Map; users = b as List; s = c as Map; });
    } catch (e) { toast('$e'); }
  }

  void toast(String t) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t))); }

  Future<void> act(String f, Map<String, dynamic> a, [String? ask]) async {
    if (ask != null) {
      final ok = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: Text(ask), actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('نه')),
        TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('بله'))]));
      if (ok != true) return;
    }
    try { await call(f, a); await load(); } catch (e) { toast('$e'); }
  }

  @override
  void initState() { super.initState(); load(); }

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(title: const Text('مدیریت کل'), actions: [IconButton(onPressed: load, icon: const Icon(Icons.refresh))]),
      body: o == null
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(12), children: [
              Text('کاربر ${o!['users']} · پیام ${o!['msgs']}'),
              for (final k in const {'server_on': 'سرور', 'svc_walkie': 'بی‌سیم', 'svc_camera': 'دوربین', 'svc_chat': 'پیام'}.entries)
                SwitchListTile(title: Text(k.value), value: s[k.key] != '0', onChanged: (v) => act('sup_set', {'p_key': k.key, 'p_value': v ? '1' : '0'})),
              TextField(controller: notice, decoration: InputDecoration(labelText: 'اطلاعیه', suffixIcon: IconButton(icon: const Icon(Icons.send), onPressed: () => act('sup_set', {'p_key': 'notice', 'p_value': notice.text})))),
              const Divider(),
              for (final p in o!['ports'] as List)
                ListTile(title: Text('پورت ${p['code']} · 👑 ${p['admin']}'), subtitle: Text('${p['msgs']} پیام'), trailing: PopupMenuButton<VoidCallback>(onSelected: (f) => f(), itemBuilder: (_) => [
                  PopupMenuItem(value: () => act('sup_port', {'p_code': p['code'], 'p_off': p['off'] != true}), child: Text(p['off'] == true ? 'فعال کردن' : 'غیرفعال کردن')),
                  PopupMenuItem(value: () => act('sup_wipe', {'p_what': 'port', 'p_code': p['code']}, 'پیام‌ها پاک شود؟'), child: const Text('پاک کردن پیام‌ها')),
                  PopupMenuItem(value: () => act('sup_del_port', {'p_code': p['code']}, 'پورت حذف شود؟'), child: const Text('حذف پورت'))])),
              const Divider(),
              for (final u in users)
                ListTile(title: Text('$u'), trailing: IconButton(icon: const Icon(Icons.delete), onPressed: () => act('sup_del_user', {'p_name': u}, '$u حذف شود؟'))),
            ]));
}
