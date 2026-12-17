import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

class AreaBottomBar extends StatelessWidget {
  const AreaBottomBar({
    required this.labels,
    required this.selectedIndex,
    required this.onSelected,
    super.key,
  });

  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  static const _icons = <IconData>[
    Icons.account_tree_outlined,
    Icons.hub_outlined,
    Icons.history_rounded,
    Icons.tune_rounded,
  ];

  static const _selectedIcons = <IconData>[
    Icons.account_tree_rounded,
    Icons.hub_rounded,
    Icons.history_rounded,
    Icons.tune_rounded,
  ];

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: t.page,
        border: Border(top: BorderSide(color: t.border)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(
            children: [
              for (var i = 0; i < labels.length; i++)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: i == selectedIndex,
                    label: labels[i],
                    child: InkWell(
                      onTap: () => onSelected(i),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 140),
                        curve: Curves.easeOut,
                        constraints: const BoxConstraints(minHeight: 48),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(
                              color: i == selectedIndex
                                  ? t.accentGraphic
                                  : Colors.transparent,
                              width: 2,
                            ),
                          ),
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 3,
                          vertical: 6,
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              i == selectedIndex
                                  ? _selectedIcons[i]
                                  : _icons[i],
                              size: 21,
                              color: i == selectedIndex
                                  ? t.accentText
                                  : t.textSecondary,
                            ),
                            const SizedBox(height: 3),
                            Text(
                              labels[i],
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(
                                    fontSize: 10,
                                    color: i == selectedIndex
                                        ? t.accentText
                                        : t.textSecondary,
                                    fontWeight: i == selectedIndex
                                        ? FontWeight.w600
                                        : FontWeight.w500,
                                  ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
