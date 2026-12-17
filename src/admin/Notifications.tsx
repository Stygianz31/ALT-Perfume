import { Bell, CheckCheck } from 'lucide-react'
import { supabase } from '../utils/supabase'
import type { DashboardModel } from './AdminDashboard'

export default function Notifications({ user, setActiveSection, setExpandedOrderId, notifications, setNotifications, notificationError, setNotificationError, notificationsOpen, setNotificationsOpen, notificationsLoading, refreshOrders, unreadNotificationCount }: Pick<DashboardModel, 'user' | 'setActiveSection' | 'setExpandedOrderId' | 'notifications' | 'setNotifications' | 'notificationError' | 'setNotificationError' | 'notificationsOpen' | 'setNotificationsOpen' | 'notificationsLoading' | 'refreshOrders' | 'unreadNotificationCount'>) {
  return (<div className="admin-notification-wrap">
              <button
                type="button"
                className="admin-notification-button"
                onClick={() => setNotificationsOpen((open) => !open)}
                aria-expanded={notificationsOpen} aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={19} />
                {unreadNotificationCount > 0 && (
                  <span className="admin-notification-count">
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="admin-notification-panel">
                  <div className="admin-notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <small>{unreadNotificationCount} unread</small>
                    </div>

                    <button
                      type="button"
                      disabled={unreadNotificationCount === 0}
                      onClick={async () => {
                        if (!user?.id) return

                        const { error } = await supabase
                          .from('admin_notifications')
                          .update({ is_read: true })
                          .eq('admin_user_id', user.id)
                          .eq('is_read', false)

                        if (error) {
                          setNotificationError('Could not update notifications. Please retry.')
                          return
                        }

                        setNotifications((previous) =>
                          previous.map((item) => ({ ...item, is_read: true }))
                        )
                      }}
                    >
                      <CheckCheck size={15} />
                      Mark all read
                    </button>
                  </div>

                  <div className="admin-notification-list">
                    {notificationError && <p role="alert">{notificationError}</p>}
{notificationsLoading ? (
                      <p className="admin-notification-empty">Loading notifications...</p>
                    ) : notifications.length === 0 ? (
                      <p className="admin-notification-empty">No notifications yet.</p>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification.id}
                          className={`admin-notification-item ${notification.is_read ? '' : 'unread'}`}
                          onClick={async () => {
                            if (!user?.id) return

                            if (!notification.is_read) {
                              const { error } = await supabase
                                .from('admin_notifications')
                                .update({ is_read: true })
                                .eq('id', notification.id)
                                .eq('admin_user_id', user.id)

                              if (error) {
                                setNotificationError('Could not update notifications. Please retry.')
                                return
                              }

                              setNotifications((previous) =>
                                previous.map((item) =>
                                  item.id === notification.id
                                    ? { ...item, is_read: true }
                                    : item
                                )
                              )
                            }

                            setActiveSection('orders')
                            setExpandedOrderId(notification.order_id)
                            setNotificationsOpen(false)
                            void refreshOrders()
                          }}
                        >
                          <span className="admin-notification-item-title">
                            {notification.title}
                          </span>
                          <span className="admin-notification-message">
                            {notification.message}
                          </span>
                          <span className="admin-notification-time">
                            {new Date(notification.created_at).toLocaleString()}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>)
}
