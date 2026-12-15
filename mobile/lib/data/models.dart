enum RunStatus { success, failed, skipped, running, inactive, notRun, unknown }

RunStatus runStatusFrom(Object? raw) {
  final value = raw?.toString().trim().toLowerCase().replaceAll('-', '_');
  return switch (value) {
    'success' || 'succeeded' || 'ok' || 'completed' => RunStatus.success,
    'failed' || 'failure' || 'error' => RunStatus.failed,
    'skipped' || 'ignored' => RunStatus.skipped,
    'running' || 'pending' || 'queued' => RunStatus.running,
    'inactive' || 'disabled' => RunStatus.inactive,
    'not_run' || 'never' || 'none' => RunStatus.notRun,
    _ => RunStatus.unknown,
  };
}

String _text(Object? value) => value?.toString() ?? '';

DateTime? _date(Object? value) {
  final raw = _text(value);
  return raw.isEmpty ? null : DateTime.tryParse(raw)?.toLocal();
}

List<String> _names(Object? value) {
  if (value is! List) return const [];
  return [
    for (final item in value)
      if (item is Map)
        _text(item['name'] ?? item['service'] ?? item['id'])
      else
        _text(item),
  ].where((name) => name.isNotEmpty).toList();
}

class Workflow {
  const Workflow({
    required this.id,
    required this.title,
    required this.description,
    required this.services,
    required this.enabled,
    required this.lastStatus,
    this.lastRun,
  });

  final String id;
  final String title;
  final String description;
  final List<String> services;
  final bool enabled;
  final RunStatus lastStatus;
  final DateTime? lastRun;

  factory Workflow.fromJson(Map<String, dynamic> json) => Workflow(
    id: _text(json['id']),
    title: _text(json['title'] ?? json['name']),
    description: _text(json['description']),
    services: _names(json['services']),
    enabled: json['enabled'] == true,
    lastStatus: runStatusFrom(json['last_status'] ?? json['lastStatus']),
    lastRun: _date(json['last_run_at'] ?? json['lastRunAt']),
  );

  Workflow copyWith({bool? enabled}) => Workflow(
    id: id,
    title: title,
    description: description,
    services: services,
    enabled: enabled ?? this.enabled,
    lastStatus: lastStatus,
    lastRun: lastRun,
  );
}

class NodeRun {
  const NodeRun({
    required this.service,
    required this.kind,
    required this.status,
  });

  final String service;

  final String kind;
  final RunStatus status;

  factory NodeRun.fromJson(Map<String, dynamic> json) => NodeRun(
    service: _text(json['service'] ?? json['name']),
    kind: _text(json['kind'] ?? json['type']),
    status: runStatusFrom(json['status']),
  );
}

class Execution {
  const Execution({
    required this.id,
    required this.workflowId,
    required this.workflowTitle,
    required this.status,
    required this.event,
    required this.nodes,
    this.startedAt,
    this.durationMs,
    this.error,
  });

  final String id;
  final String workflowId;
  final String workflowTitle;
  final RunStatus status;
  final String event;
  final List<NodeRun> nodes;
  final DateTime? startedAt;
  final int? durationMs;
  final String? error;

  factory Execution.fromJson(Map<String, dynamic> json) {
    final workflow = json['workflow'];
    final nodes = json['nodes'];
    final duration = json['duration_ms'] ?? json['durationMs'];
    final error = _text(json['error']);
    return Execution(
      id: _text(json['id']),
      workflowId: _text(
        json['workflow_id'] ??
            json['workflowId'] ??
            (workflow is Map ? workflow['id'] : null),
      ),
      workflowTitle: _text(
        json['workflow_title'] ??
            json['workflowTitle'] ??
            (workflow is Map ? workflow['title'] ?? workflow['name'] : null),
      ),
      status: runStatusFrom(json['status']),
      event: _text(json['event']),
      startedAt: _date(json['started_at'] ?? json['startedAt']),
      durationMs: duration is num ? duration.toInt() : null,
      error: error.isEmpty ? null : error,
      nodes: [
        if (nodes is List)
          for (final node in nodes)
            if (node is Map<String, dynamic>) NodeRun.fromJson(node),
      ],
    );
  }
}

class ServiceConnection {
  const ServiceConnection({
    required this.id,
    required this.name,
    required this.connected,
    required this.expired,
    required this.detail,
  });

  final String id;
  final String name;
  final bool connected;
  final bool expired;
  final String detail;

  factory ServiceConnection.fromJson(Map<String, dynamic> json) {
    final status = _text(json['status']).toLowerCase();
    return ServiceConnection(
      id: _text(json['id'] ?? json['name']),
      name: _text(json['name'] ?? json['title'] ?? json['id']),
      connected: json['connected'] == true || status == 'connected',
      expired: json['expired'] == true || status == 'expired',
      detail: _text(json['detail'] ?? json['description']),
    );
  }
}
