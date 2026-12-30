import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';

class Rtc extends ChangeNotifier {
  final String id;
  final void Function(Map<String, dynamic>) send;
  Rtc(this.id, this.send);
  MediaStream? local;
  final pcs = <String, RTCPeerConnection>{};
  final views = <String, RTCVideoRenderer>{};
  final early = <String, List<RTCIceCandidate>>{};

  Future<void> show(String key, MediaStream s) async {
    var v = views[key];
    if (v == null) {
      v = RTCVideoRenderer();
      await v.initialize();
      views[key] = v;
    }
    v.srcObject = s;
    notifyListeners();
  }

  Future<RTCPeerConnection> make(String peer, String role) async {
    await pcs.remove('$role$peer')?.close();
    final pc = await createPeerConnection({'iceServers': [{'urls': 'stun:stun.l.google.com:19302'}], 'sdpSemantics': 'unified-plan'});
    pcs['$role$peer'] = pc;
    pc.onIceCandidate = (c) => send({'k': 'ice', 'from': id, 'to': peer, 'role': role, 'c': c.toMap()});
    pc.onTrack = (e) { if (e.streams.isNotEmpty && role == 'i') show(peer, e.streams.first); };
    return pc;
  }

  Future<void> start(Iterable<String> peers) async {
    local = await navigator.mediaDevices.getUserMedia({'audio': true, 'video': {'facingMode': 'user'}});
    await show('me', local!);
    for (final p in peers) { await offer(p); }
  }

  Future<void> offer(String to) async {
    if (local == null || to == id) return;
    final pc = await make(to, 'o');
    for (final t in local!.getTracks()) { await pc.addTrack(t, local!); }
    final d = await pc.createOffer();
    await pc.setLocalDescription(d);
    send({'k': 'offer', 'from': id, 'to': to, 'sdp': d.toMap()});
  }

  Future<void> handle(Map m) async {
    if (m['to'] != id && m['to'] != 'all') return;
    final f = '${m['from']}';
    if (m['k'] == 'ice') {
      final key = '${m['role'] == 'o' ? 'i' : 'o'}$f';
      final c = RTCIceCandidate(m['c']['candidate'], m['c']['sdpMid'], m['c']['sdpMLineIndex']);
      final pc = pcs[key];
      if (pc == null || await pc.getRemoteDescription() == null) {
        (early[key] ??= []).add(c);
      } else {
        await pc.addCandidate(c);
      }
      return;
    }
    final role = m['k'] == 'offer' ? 'i' : 'o';
    final pc = role == 'i' ? await make(f, 'i') : pcs['o$f'];
    if (pc == null) return;
    await pc.setRemoteDescription(RTCSessionDescription(m['sdp']['sdp'], m['sdp']['type']));
    for (final c in early.remove('$role$f') ?? <RTCIceCandidate>[]) { await pc.addCandidate(c); }
    if (role == 'i') {
      final a = await pc.createAnswer();
      await pc.setLocalDescription(a);
      send({'k': 'answer', 'from': id, 'to': f, 'sdp': a.toMap()});
    }
  }

  Future<void> stop() async {
    for (final t in local?.getTracks() ?? <MediaStreamTrack>[]) { await t.stop(); }
    await local?.dispose();
    local = null;
    for (final p in pcs.values) { await p.close(); }
    pcs.clear();
    early.clear();
    for (final v in views.values) { v.srcObject = null; await v.dispose(); }
    views.clear();
    notifyListeners();
  }

  void flip() { if (local != null) Helper.switchCamera(local!.getVideoTracks().first); }

  Widget grid() => ListenableBuilder(
      listenable: this,
      builder: (c, _) => ListView(children: [for (final v in views.values) SizedBox(height: 240, child: RTCVideoView(v))]));
}
