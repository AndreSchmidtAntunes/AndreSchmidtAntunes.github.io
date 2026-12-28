void UpdateBillboardState() {
    if (!m_camera || !m_billboardVisual) return;

    Vector3 look_target = m_camera.transform.position;
    Vector3 dir_to_cam = (look_target - transform.position).normalized;

    m_billboardVisual.position = dir_to_cam * z_offset + transform.position +
                                 (m_offset.x * m_camera.transform.right) + (m_offset.y * m_camera.transform.up);
    if (m_mode == FacingMode.CameraPosition)
        m_billboardVisual.LookAt(look_target);
    else if (m_mode == FacingMode.CameraForward) {
        look_target.y = m_billboardVisual.position.y;
        m_billboardVisual.LookAt(look_target);
    }

    m_billboardVisual.transform.Rotate(Vector3.forward, m_rotation);
    float distance_to_camera = (transform.position - m_camera.transform.position).magnitude;
    float visual_distance_to_camera = (m_billboardVisual.position - m_camera.transform.position).magnitude;
    m_billboardVisual.localScale = Vector3.one * m_scale * visual_distance_to_camera / distance_to_camera;

    if (m_flip) m_billboardVisual.Rotate(0, 180, 0);
}