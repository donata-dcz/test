const _monthsFr = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];
const _monthsEn = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

String _two(int n) => n.toString().padLeft(2, '0');

String formatDateTime(DateTime? time, bool english) {
  if (time == null) return '–';
  final month = (english ? _monthsEn : _monthsFr)[time.month - 1];
  return '${time.day} $month ${_two(time.hour)}:${_two(time.minute)}';
}

String formatWhen(DateTime? time, bool english, {DateTime? now}) {
  if (time == null) return english ? 'Never' : 'Jamais';
  final delta = (now ?? DateTime.now()).difference(time);
  if (delta.isNegative || delta.inMinutes < 1) {
    return english ? 'Just now' : 'À l’instant';
  }
  if (delta.inMinutes < 60) {
    return english
        ? '${delta.inMinutes} min ago'
        : 'Il y a ${delta.inMinutes} min';
  }
  if (delta.inHours < 24) {
    return english ? '${delta.inHours} h ago' : 'Il y a ${delta.inHours} h';
  }
  return formatDateTime(time, english);
}

String formatDuration(int? milliseconds, bool english) {
  if (milliseconds == null) return '–';
  if (milliseconds < 1000) return '$milliseconds ms';
  final seconds = (milliseconds / 1000).toStringAsFixed(1);
  return '${english ? seconds : seconds.replaceAll('.', ',')} s';
}

String shortId(String id) => id.length <= 8 ? id : id.substring(0, 8);
