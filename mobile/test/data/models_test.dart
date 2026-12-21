import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/data/api.dart';
import 'package:mobile/data/models.dart';

void main() {
  group('RunStatus', () {
    test('maps the server vocabulary and falls back to unknown', () {
      expect(runStatusFrom('success'), RunStatus.success);
      expect(runStatusFrom('FAILED'), RunStatus.failed);
      expect(runStatusFrom('not-run'), RunStatus.notRun);
      expect(runStatusFrom(null), RunStatus.unknown);
      expect(runStatusFrom('something else'), RunStatus.unknown);
    });
  });

  group('Workflow.fromJson', () {
    test('reads the expected fields', () {
      final workflow = Workflow.fromJson({
        'id': 7,
        'title': 'Invoices',
        'description': 'Files invoices',
        'services': [
          'Gmail',
          {'name': 'Drive'},
        ],
        'enabled': true,
        'last_status': 'success',
        'last_run_at': '2026-12-10T10:00:00Z',
      });
      expect(workflow.id, '7');
      expect(workflow.title, 'Invoices');
      expect(workflow.services, ['Gmail', 'Drive']);
      expect(workflow.enabled, isTrue);
      expect(workflow.lastStatus, RunStatus.success);
      expect(workflow.lastRun, isNotNull);
    });

    test('tolerates missing optional fields', () {
      final workflow = Workflow.fromJson({'id': 'a', 'name': 'Minimal'});
      expect(workflow.title, 'Minimal');
      expect(workflow.enabled, isFalse);
      expect(workflow.services, isEmpty);
      expect(workflow.lastRun, isNull);
    });
  });

  group('Execution.fromJson', () {
    test('reads nodes, error and duration', () {
      final execution = Execution.fromJson({
        'id': 'e1',
        'workflow': {'id': 'w1', 'title': 'Invoices'},
        'status': 'failed',
        'duration_ms': 3400,
        'error': 'Webhook not found',
        'nodes': [
          {'service': 'GitHub', 'kind': 'trigger', 'status': 'success'},
          {'service': 'Discord', 'kind': 'reaction', 'status': 'failed'},
        ],
      });
      expect(execution.workflowId, 'w1');
      expect(execution.workflowTitle, 'Invoices');
      expect(execution.status, RunStatus.failed);
      expect(execution.durationMs, 3400);
      expect(execution.error, 'Webhook not found');
      expect(execution.nodes.map((n) => n.service).toList(), [
        'GitHub',
        'Discord',
      ]);
    });
  });

  group('session storage format', () {
    test('round-trips user, token and cookie', () {
      const session = AreaSession(
        user: {'username': 'ana'},
        token: 't',
        cookie: 'sid=1',
      );
      final restored = AreaSession.fromJsonString(session.toJsonString())!;
      expect(restored.username, 'ana');
      expect(restored.token, 't');
      expect(restored.cookie, 'sid=1');
    });

    test('accepts the older format (bare user object) and rejects garbage', () {
      expect(AreaSession.fromJsonString('{"email":"a@b.c"}')!.email, 'a@b.c');
      expect(AreaSession.fromJsonString('not json'), isNull);
      expect(AreaSession.fromJsonString('[1,2]'), isNull);
    });
  });

  group('Set-Cookie parsing', () {
    test('keeps name=value pairs and ignores attributes', () {
      expect(
        cookieFromHeaders({'set-cookie': 'sid=abc; Path=/; HttpOnly'}),
        'sid=abc',
      );
    });

    test('splits folded headers but not the comma inside Expires', () {
      expect(
        cookieFromHeaders({
          'set-cookie':
              'a=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Path=/, b=2; Path=/',
        }),
        'a=1; b=2',
      );
    });

    test('returns null when there is no cookie', () {
      expect(cookieFromHeaders({}), isNull);
    });
  });

  group('mergeServices', () {
    test('lists the six services even when the server sends none', () {
      final services = mergeServices(const []);
      expect(services.map((s) => s.name), [
        'Minuteur',
        'RSS et HTTP',
        'Discord',
        'GitHub',
        'Google',
        'Notion',
      ]);
      expect(services.first.usable, isTrue);
      expect(services.last.connected, isFalse);
    });

    test('keeps what the server knows and applies local choices', () {
      final services = mergeServices(
        const [
          ServiceConnection(
            id: 'gmail',
            name: 'Gmail',
            connected: true,
            expired: false,
            detail: '',
          ),
        ],
        localAccounts: {'github'},
        paused: {'timer'},
      );
      ServiceConnection byId(String id) =>
          services.firstWhere((s) => s.id == id);
      expect(byId('google').connected, isTrue);
      expect(byId('github').connected, isTrue);
      expect(byId('timer').enabled, isFalse);
    });
  });
}
