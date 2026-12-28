private void CycleLines() {

    current_line = m_dialogueType switch {
        DialogueType.Cycle =>  
            // Cyclically increments and resets the current line.
            current_line = ++current_line % m_dialogue_lines.Length,
        
        DialogueType.RepeatLast => 
            // Increments and resets the current line, then permanently repeats the last line.
            current_line = Mathf.Min(++current_line, m_dialogue_lines.Length - 1),
        
        DialogueType.CycleRandom =>  
            // Get a random line that isn't the current line.
            current_line = (current_line + Random.Range(1, m_dialogue_lines.Length)) % m_dialogue_lines.Length,
        
        _ => throw new ArgumentOutOfRangeException()
    };
    
    foreach (var tmp in DialogueTMPs) {
        if (tmp.isActiveAndEnabled) tmp.text = m_dialogue_lines[current_line];
    }
}