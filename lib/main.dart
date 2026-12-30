import 'rules.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'package:audioplayers/audioplayers.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:record/record.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'admin.dart';
import 'rtc.dart';

const green = Color(0xFF2B8A3E), orange = Color(0xFFF76707);
SupabaseClient get sb => Supabase.instance.client;
String rnd() => List.generate(16, (_) => Random.secure().nextInt(256).toRadixString(16).padLeft(2, '0')).join();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Supabase.initialize(url: 'https://sndqtliabbjxjvpvmgob.supabase.co', anonKey: 'sb_publishable_cdy57tPl9krLYw7GVstKTg_xa3UZmXm');
  runApp(MaterialApp(
    title: 'کاکتوس',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: green, secondary: orange)),
    builder: (c, child) => Directionality(textDirection: TextDirection.rtl, child: Net(child: child!)),
    home: const Login(),
  ));
}

class Net extends StatelessWidget {
  final Widget child;
  const Net({super.key, required this.child});
  @override
  Widget build(BuildContext context) => StreamBuilder<List<ConnectivityResult>>(
      stream: Connectivity().onConnectivityChanged,
      builder: (c, s) => Stack(children: [
            child,
            if (s.data?.every((r) => r == ConnectivityResult.none) ?? false)
              const Positioned.fill(
                  child: Material(
                      child: DecoratedBox(
                          decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [green, Color(0xFFFCC419)])),
                          child: Center(child: Text('🌵\n\nاینترنت قطع شده است\nلطفاً اینترنت خود را وصل کنید', textAlign: TextAlign.center, style: TextStyle(fontSize: 22, color: Colors.white, height: 1.8)))))),
          ]));
}

class Login extends StatefulWidget {
  const Login({super.key});
  @override
  State<Login> createState() => _Login();
}

class _Login extends State<Login> {
  final name = TextEditingController(), code = TextEditingController(), pw = TextEditingController();
  String msg = '';
  bool busy = false;

  @override
  void initState() {
    super.initState();
    [Permission.camera, Permission.microphone, Permission.notification].request();
    SharedPreferences.getInstance().then((p) {
      name.text = p.getString('name') ?? '';
      code.text = p.getString('code') ?? '';
    });
  }

  Future<void> enter() async {
    final n = name.text.trim(), c = code.text.trim().toLowerCase();
    if (n.isEmpty || c.isEmpty) return;
    setState(() { busy = true; msg = ''; });
    try {
      if (n.contains('@')) {
        final tk = await sb.rpc('super_login', params: {'p_name': n, 'p_port': c});
        if (tk == null) throw 'کد اشتباه یا قفل است';
        if (!mounted) return;
        await Navigator.push(context, MaterialPageRoute(builder: (_) => Admin('$tk')));
        if (mounted) setState(() => busy = false);
        return;
      }
      final p = await SharedPreferences.getInstance();
      if (p.getBool('rules') != true) {
        if (!mounted || !await showRules(context)) { if (mounted) setState(() => busy = false); return; }
        await p.setBool('rules', true);
      }
      final secret = p.getString('secret') ?? rnd();
      await p.setString('secret', secret);
      if (await sb.rpc('claim_name', params: {'p_name': n, 'p_secret': secret}) != true) throw 'این اسم روی دستگاه دیگری ثبت شده است';
      if (await sb.rpc('port_off', params: {'p_code': c}) == true) throw 'این پورت غیرفعال است';
      final check = await sb.rpc('port_check', params: {'p_code': c, 'p_pw': pw.text});
      if (check == 'need' || check == 'bad') throw 'رمز پورت را درست وارد کنید';
      final admin = await sb.rpc('claim_channel', params: {'p_code': c, 'p_name': n, 'p_secret': secret});
      await p.setString('name', n);
      await p.setString('code', c);
      var topic = 'room-$c';
      if (check == 'ok') topic += '-${sha256.convert(utf8.encode('topic|$c|${pw.text}')).toString().substring(0, 12)}';
      if (!mounted) return;
      await Navigator.push(context, MaterialPageRoute(builder: (_) => Room(n, c, secret, topic, '$admin'.toLowerCase() == n.toLowerCase())));
    } catch (e) {
      msg = '$e';
    }
    if (mounted) setState(() => busy = false);
  }

  Widget field(TextEditingController c, String label, {bool hide = false}) => Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(controller: c, obscureText: hide, decoration: InputDecoration(labelText: label, filled: true, border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)))));

  @override
  Widget build(BuildContext context) => Scaffold(
      body: Center(
          child: SingleChildScrollView(
              padding: const EdgeInsets.all(28),
              child: Column(children: [
                const Text('🌵', style: TextStyle(fontSize: 72)),
                const Text('کاکتوس', style: TextStyle(fontSize: 30, fontWeight: FontWeight.bold, color: green)),
                const SizedBox(height: 24),
                field(name, 'اسم شما'),
                field(code, 'پورت'),
                field(pw, 'رمز پورت (اگر دارد)', hide: true),
                FilledButton(style: FilledButton.styleFrom(backgroundColor: orange, minimumSize: const Size.fromHeight(52)), onPressed: busy ? null : enter, child: Text(busy ? '...' : 'ورود')),
                TextButton(onPressed: () => showRules(context), child: const Text('قوانین')),
                Text(msg, style: const TextStyle(color: Colors.red)),
              ]))));
}

class Room extends StatefulWidget {
  final String name, code, secret, topic;
  final bool admin;
  const Room(this.name, this.code, this.secret, this.topic, this.admin, {super.key});
  @override
  State<Room> createState() => _Room();
}

class _Room extends State<Room> {
  final id = rnd(), input = TextEditingController();
  final msgs = <Map>[];
  final asked = <String>{};
  final rec = AudioRecorder(), player = AudioPlayer();
  final queue = <Map>[];
  late RealtimeChannel room;
  RealtimeChannel? cls;
  String token = '', status = 'آماده';
  List<String> members = [], online = [];
  bool talking = false, playing = false, syncing = false;
  Timer? timer, limit;
  int tab = 0;
  bool live = false, living = false;
  late final Rtc call = Rtc(id, (m) => cls?.cast('sig', m));
  late final Rtc show = Rtc(id, (m) => room.cast('sig', m));
  Iterable<String> get peers => room.presenceState().expand((s) => s.presences).map((x) => '${x.payload['id']}').where((x) => x != id);

  void onMode(Map m) {
    if (living) return;
    up(() { live = m['m'] == 'live'; if (live) tab = 2; });
    if (!live) show.stop();
  }

  Future<void> toggleCall() async {
    try { call.local == null ? await call.start(peers) : await call.stop(); } catch (e) { up(() => status = 'دوربین باز نشد'); }
    up(() {});
  }

  Future<void> toggleLive() async {
    if (living) {
      living = false;
      await room.cast('mode', {'from': id, 'm': ''});
      await show.stop();
    } else {
      await call.stop();
      living = true;
      await room.cast('mode', {'from': id, 'm': 'live'});
      try { await show.start(peers); } catch (e) { living = false; }
    }
    up(() {});
  }

  Widget video() => Column(children: [
        Wrap(spacing: 8, children: [
          if (cls != null && !living) FilledButton(onPressed: toggleCall, child: Text(call.local == null ? 'شروع تماس' : 'پایان تماس')),
          if (widget.admin) FilledButton(style: FilledButton.styleFrom(backgroundColor: orange), onPressed: toggleLive, child: Text(living ? 'پایان پخش' : 'پخش زنده')),
          IconButton(onPressed: () => living ? show.flip() : call.flip(), icon: const Icon(Icons.cameraswitch)),
        ]),
        Expanded(child: live || living ? show.grid() : call.grid()),
      ]);

  Map body(Map p) => p['payload'] is Map ? p['payload'] as Map : p;
  void up(VoidCallback f) { if (mounted) setState(f); }

  @override
  void initState() {
    super.initState();
    room = sb.channel(widget.topic, opts: RealtimeChannelConfig(key: id));
    room
        .onBroadcast(event: 'chat', callback: (p) => up(() => msgs.add(body(p))))
        .onBroadcast(event: 'clschg', callback: (_) => sync())
        .onBroadcast(event: 'clsreq', callback: (p) { if (widget.admin) up(() => asked.add('${body(p)['name']}')); })
        .onBroadcast(event: 'mode', callback: (p) => onMode(body(p)))
        .onBroadcast(event: 'sig', callback: (p) { if (live || living) show.handle(body(p)); })
        .onPresenceJoin((e) {
          if (!living) return;
          room.cast('mode', {'from': id, 'm': 'live'});
          for (final x in e.newPresences) { show.offer('${x.payload['id']}'); }
        })
        .onPresenceSync((_) => up(() => online = room.presenceState().expand((s) => s.presences).map((x) => '${x.payload['name']}').toSet().toList()))
        .subscribe((s, e) { if (s == RealtimeSubscribeStatus.subscribed) room.track({'id': id, 'name': widget.name}); });
    sb.rpc('get_msgs', params: {'p_code': widget.code}).then((r) => up(() => msgs.insertAll(0, (r as List).map((m) => {'name': m['name'], 'text': m['body']})))).catchError((_) {});
    sync();
    timer = Timer.periodic(const Duration(seconds: 5), (_) => sync());
  }

  Map<String, dynamic> get me => {'p_code': widget.code, 'p_name': widget.name, 'p_secret': widget.secret};

  Future<void> sync() async {
    if (syncing) return;
    syncing = true;
    try {
      final d = await sb.rpc('class_get', params: me);
      final t = d == null ? '' : '${d['token']}';
      if (mounted && t != token) {
        if (cls != null) await sb.removeChannel(cls!);
        cls = null;
        await call.stop();
        token = t;
        if (t.isNotEmpty) {
          cls = sb.channel('cls-$t');
          cls!.onBroadcast(event: 'audio', callback: (p) { queue.add(body(p)); play(); }).onBroadcast(event: 'sig', callback: (p) => call.handle(body(p))).subscribe();
        }
      }
      up(() => members = d == null ? [] : List<String>.from(d['members'] ?? []));
    } catch (_) {}
    syncing = false;
  }

  Future<void> play() async {
    if (playing) return;
    playing = true;
    while (queue.isNotEmpty && mounted) {
      final a = queue.removeAt(0);
      try {
        final ext = '${a['mime']}'.contains('mp4') ? 'm4a' : 'webm';
        final f = File('${(await getTemporaryDirectory()).path}/in.$ext');
        await f.writeAsBytes(base64Decode('${a['data']}'));
        up(() => status = '🔊 ${a['name']}');
        final done = player.onPlayerComplete.first;
        await player.play(DeviceFileSource(f.path));
        await done.timeout(const Duration(seconds: 35));
      } catch (_) {}
    }
    playing = false;
    up(() => status = 'آماده');
  }

  Future<void> talk() async {
    if (talking || cls == null || !await rec.hasPermission()) return;
    talking = true;
    final path = '${(await getTemporaryDirectory()).path}/out.m4a';
    await rec.start(const RecordConfig(encoder: AudioEncoder.aacLc, bitRate: 24000, numChannels: 1), path: path);
    if (!talking) { await rec.stop(); return; }
    limit = Timer(const Duration(seconds: 30), release);
    up(() => status = '🎙 در حال صحبت...');
  }

  Future<void> release() async {
    if (!talking) return;
    talking = false;
    limit?.cancel();
    final path = await rec.stop();
    if (path == null || cls == null) return;
    final data = base64Encode(await File(path).readAsBytes());
    await cls!.cast('audio', {'name': widget.name, 'mime': 'audio/mp4', 'data': data});
    up(() => status = 'ارسال شد ✓');
  }

  Future<void> send() async {
    final t = input.text.trim();
    if (t.isEmpty) return;
    input.clear();
    final m = {'name': widget.name, 'text': t, 'from': id};
    up(() => msgs.add(m));
    await room.cast('chat', m);
    try { await sb.rpc('post_msg', params: {...me, 'p_text': t}); } catch (_) {}
  }

  Future<void> pick() async {
    final sel = members.toSet();
    final names = {...members, ...asked, ...online}..remove(widget.name);
    final ok = await showDialog<bool>(
        context: context,
        builder: (c) => StatefulBuilder(
            builder: (c, set) => AlertDialog(
                    title: const Text('حداکثر ۴ دانش‌آموز'),
                    content: SizedBox(
                        width: 320,
                        child: ListView(shrinkWrap: true, children: [
                          for (final n in names)
                            CheckboxListTile(title: Text(asked.contains(n) ? '$n ✋' : n), value: sel.contains(n), onChanged: (v) => set(() { if (v != true) { sel.remove(n); } else if (sel.length < 4) { sel.add(n); } }))
                        ])),
                    actions: [TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('تأیید'))])));
    if (ok != true) return;
    try {
      await sb.rpc('class_set', params: {...me, 'p_members': sel.toList()});
      asked.removeAll(sel);
      await room.cast('clschg', {});
      await sync();
    } catch (e) {
      up(() => status = 'ثبت نشد');
    }
  }

  @override
  void dispose() {
    call.stop();
    show.stop();
    timer?.cancel();
    limit?.cancel();
    sb.removeChannel(room);
    if (cls != null) sb.removeChannel(cls!);
    rec.dispose();
    player.dispose();
    super.dispose();
  }

  Widget chat() => Column(children: [
        Expanded(
            child: ListView(reverse: true, padding: const EdgeInsets.all(12), children: [
          for (final m in msgs.reversed)
            Card(color: m['name'] == widget.name ? const Color(0xFFFFE8CC) : null, child: ListTile(title: Text('${m['text'] ?? '📎 ${m['fname'] ?? 'فایل'} (در سایت باز کنید)'}'), subtitle: Text('${m['name']}')))
        ])),
        Padding(
            padding: const EdgeInsets.all(8),
            child: Row(children: [
              Expanded(child: TextField(controller: input, onSubmitted: (_) => send(), decoration: const InputDecoration(hintText: 'پیام...'))),
              IconButton.filled(onPressed: send, icon: const Icon(Icons.send)),
            ])),
      ]);

  Widget walkie() => Center(
      child: cls == null
          ? const Text('⏳ بی‌سیم بعد از تأیید معلم باز می‌شود')
          : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Listener(
                  onPointerDown: (_) => talk(),
                  onPointerUp: (_) => release(),
                  onPointerCancel: (_) => release(),
                  child: CircleAvatar(radius: 100, backgroundColor: talking ? orange : green, child: const Icon(Icons.mic, size: 90, color: Colors.white))),
              const SizedBox(height: 20),
              Text(status),
              Text('کلاس: ${members.join('، ')}'),
            ]));

  @override
  Widget build(BuildContext context) => Scaffold(
      appBar: AppBar(
          backgroundColor: green,
          foregroundColor: Colors.white,
          title: Text('🌵 پورت ${widget.code} · ${online.length} آنلاین'),
          actions: [
            widget.admin
                ? IconButton(onPressed: pick, icon: Badge(isLabelVisible: asked.isNotEmpty, label: Text('${asked.length}'), child: const Icon(Icons.group_add)))
                : IconButton(
                    onPressed: () {
                      room.cast('clsreq', {'name': widget.name});
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('درخواست فرستاده شد')));
                    },
                    icon: const Icon(Icons.back_hand)),
          ]),
      body: tab == 0 ? chat() : tab == 1 ? walkie() : video(),
      bottomNavigationBar: NavigationBar(
          selectedIndex: tab,
          onDestinationSelected: (i) => setState(() => tab = i),
          destinations: const [NavigationDestination(icon: Icon(Icons.chat), label: 'پیام'), NavigationDestination(icon: Icon(Icons.mic), label: 'بی‌سیم'), NavigationDestination(icon: Icon(Icons.videocam), label: 'تصویر')]));
}
