import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/data/api.dart';
import 'package:mobile/data/backend.dart';
import 'package:mobile/data/controller.dart';
import 'package:mobile/data/models.dart';

class _FakeRepository implements AreaRepository {
  _FakeRepository({this.toggleError, this.listError});

  final Object? toggleError;
  final Object? listError;

  final _workflow = const Workflow(
    id: 'w1',
    title: 'Invoices',
    description: '',
    services: [],
    enabled: true,
    lastStatus: RunStatus.success,
  );

  @override
  Future<List<Workflow>> workflows() async {
    if (listError != null) throw listError!;
    return [_workflow];
  }

  @override
  Future<Workflow> setWorkflowEnabled(String id, bool enabled) async {
    if (toggleError != null) throw toggleError!;
    return _workflow.copyWith(enabled: enabled);
  }

  @override
  Future<List<Execution>> executions({String? workflowId}) async => const [];

  @override
  Future<List<ServiceConnection>> services() async => const [];
}

void main() {
  test('loads data and reaches the ready state', () async {
    final controller = DataController(_FakeRepository(), onUnauthorized: () {});
    await controller.loadAll();
    expect(controller.workflowsState, LoadState.ready);
    expect(controller.workflows, hasLength(1));
  });

  test('toggle updates the workflow with the server answer', () async {
    final controller = DataController(_FakeRepository(), onUnauthorized: () {});
    await controller.loadAll();
    final error = await controller.setWorkflowEnabled(
      controller.workflows.first,
      false,
    );
    expect(error, isNull);
    expect(controller.workflows.first.enabled, isFalse);
  });

  test(
    'toggle rolls back and reports the error when the server refuses',
    () async {
      final controller = DataController(
        _FakeRepository(toggleError: const AreaApiException(500, '')),
        onUnauthorized: () {},
      );
      await controller.loadAll();
      final error = await controller.setWorkflowEnabled(
        controller.workflows.first,
        false,
      );
      expect(error, isA<AreaApiException>());
      expect(controller.workflows.first.enabled, isTrue);
    },
  );

  test('a 401 asks the app to sign the user out', () async {
    var signedOut = 0;
    final controller = DataController(
      _FakeRepository(listError: const AreaApiException(401, '')),
      onUnauthorized: () => signedOut++,
    );
    await controller.loadWorkflows();
    expect(signedOut, 1);
  });

  test('a network failure shows an error state, not a crash', () async {
    final controller = DataController(
      _FakeRepository(listError: const FormatException('bad')),
      onUnauthorized: () {},
    );
    await controller.loadWorkflows();
    expect(controller.workflowsState, LoadState.error);
  });
}
